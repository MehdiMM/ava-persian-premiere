// SPDX-License-Identifier: GPL-3.0-or-later
import AVFoundation
import Foundation

struct Failure: LocalizedError {
    let errorDescription: String?
    init(_ text: String) { errorDescription = text }
}
struct Word: Codable {
    let text: String
    let start, end: Double
    let join: Bool?
}
struct Cue {
    var start, end: Double
    var line: String
}
func timestamp(_ sec: Double) -> String {
    let ms = Int((sec * 1000).rounded())
    return String(format: "%02d:%02d:%02d,%03d", ms / 3600000, ms / 60000 % 60, ms / 1000 % 60, ms % 1000)
}
func captions(_ words: [Word], duration: Double) -> [Cue] {
    var cues = [Cue]()
    var group = [Word]()
    func phrase(_ list: [Word]) -> String {
        var str = ""
        for w in list {
            if !str.isEmpty && w.join != true && !"،.!?؛؟:…".contains(w.text) { str += " " }
            str += w.text
        }
        return str
    }
    func flush() {
        guard let a = group.first, let b = group.last else { return }
        let line = phrase(group)
        let parts = line.split(separator: " ")
        var wrapped = line
        if line.count > 39 && parts.count > 1 {
            var cost = Int.max
            for i in 1..<parts.count {
                let left = parts[..<i].joined(separator: " "), right = parts[i...].joined(separator: " ")
                if abs(left.count-right.count) < cost {
                    wrapped = left + "\n" + right
                    cost = abs(left.count-right.count)
                }
            }
        }
        let start = max(0, a.start - 0.045)
        let end = min(duration, max(start + 1.0, b.end + 0.18))
        if end > start { cues.append(Cue(start:start, end:end, line:wrapped)) }
        group.removeAll(keepingCapacity:true)
    }
    for w in words where !w.text.isEmpty {
        if let prev = group.last, let first = group.first, w.join != true {
            let pause = w.start - prev.end
            let stop = prev.text.last.map { ".!؟?…".contains($0) } ?? false
            if pause >= 0.62 || (stop && w.start-first.start >= 1.1) ||
                w.end-first.start > 5.3 || phrase(group).count + w.text.count > 71 ||
                (pause > 0.28 && w.start-first.start > 3.2) { flush() }
        }
        group.append(w)
    }
    flush()
    for i in cues.indices.dropLast() {
        cues[i].end = min(cues[i].end, cues[i+1].start)
    }
    return cues.filter { $0.end - $0.start >= 0.001 }
}

func recognize(input: URL, folder: URL) async throws {
    let root = URL(fileURLWithPath:CommandLine.arguments[0]).standardizedFileURL.deletingLastPathComponent()
    var err = [CChar](repeating:0,count:1024)
    guard let model = tinyasr_load_file(root.appendingPathComponent("fa.tzf").path,
                                       root.appendingPathComponent("vad.onnx").path,&err,1024)
        else { throw Failure("Could not load TinyASR. " + String(cString: err)) }
    defer { tinyasr_free(model) }
    var performance: UInt32 = 2, size = MemoryLayout<UInt32>.size
    sysctlbyname("hw.perflevel0.physicalcpu", &performance, &size, nil, 0)
    tinyasr_set_threads(model,min(performance,6))
    guard let job = tinyasr_file_new(model,"fa",0,&err,1024)
        else { throw Failure(String(cString:err)) }
    defer { tinyasr_file_free(job) }
    var words = [Word]()
    func drain() throws {
        while let p = tinyasr_file_next(job) {
            words += try JSONDecoder().decode([Word].self, from:Data(bytes:p,count:strlen(p)))
        }
    }
    let asset = AVURLAsset(url:input,options:[AVURLAssetPreferPreciseDurationAndTimingKey:true])
    let tracks = try await asset.loadTracks(withMediaType:.audio)
    guard !tracks.isEmpty else { throw Failure("No readable audio. Use a WAV file or a video with sound.") }
    let reader = try AVAssetReader(asset:asset)
    let out = AVAssetReaderAudioMixOutput(audioTracks:tracks,audioSettings:[
        AVFormatIDKey:kAudioFormatLinearPCM, AVSampleRateKey:16000.0, AVNumberOfChannelsKey:1,
        AVLinearPCMBitDepthKey:32, AVLinearPCMIsFloatKey:true, AVLinearPCMIsBigEndianKey:false,
        AVLinearPCMIsNonInterleaved:false])
    guard reader.canAdd(out) else { throw Failure("Cannot mix this audio. Try a PCM WAV export.") }
    reader.add(out)
    guard reader.startReading() else { throw reader.error ?? Failure("Cannot decode this media.") }
    var fed = 0, progress = -1
    let duration = try await asset.load(.duration).seconds
    let zeros = [Float](repeating:0,count:16000)
    func feed(_ samples: [Float], _ n:Int) throws {
        samples.withUnsafeBufferPointer { tinyasr_file_push(job,$0.baseAddress,n) }
        fed += n
        try drain()
    }
    // Give the speech detector a quiet lead-in even on hard cuts at the start.
    let lead = 8000
    zeros.withUnsafeBufferPointer { tinyasr_file_push(job,$0.baseAddress,lead) }
    try drain()
    while try autoreleasepool(invoking: { () throws -> Bool in
        guard let buffer = out.copyNextSampleBuffer() else { return false }
        guard let block = CMSampleBufferGetDataBuffer(buffer) else { throw Failure("Audio data is missing.") }
        let stamp = CMSampleBufferGetPresentationTimeStamp(buffer).seconds
        if stamp.isFinite && stamp > 0 {
            let gap = Int((stamp*16000).rounded()) - fed
            if gap > 32 {
                var left = gap
                while left > 0 { let count = min(left,16000); try feed(zeros,count); left -= count }
            }
        }
        let bytes = CMBlockBufferGetDataLength(block)
        guard bytes % 4 == 0 else { throw Failure("Unexpected PCM layout.") }
        var pcm = [Float](repeating:0,count:bytes/4)
        let status = pcm.withUnsafeMutableBytes { raw -> OSStatus in
            guard let base = raw.baseAddress else { return -1 }
            return CMBlockBufferCopyDataBytes(block,atOffset:0,dataLength:bytes,destination:base)
        }
        guard status == noErr else { throw Failure("Failed to read audio samples.") }
        try feed(pcm,pcm.count)
        if duration.isFinite && duration > 0 {
            let value = min(99, Int(Double(fed)*100/(duration*16000)))
            if value > progress { print(value); fflush(stdout); progress = value }
        }
        return true
    }) {}
    guard reader.status == .completed else { throw reader.error ?? Failure("Audio decoding stopped early.") }
    let actual = Double(fed)/16000
    try feed(zeros,16000)
    tinyasr_file_finish(job)
    try drain()
    let offset = Double(lead)/16000
    words = words.map { w in
        Word(text:w.text, start:min(actual,max(0,w.start-offset)),
             end:min(actual,max(0,w.end-offset)),join:w.join)
    }
    let cues = captions(words,duration:actual)
    guard !cues.isEmpty else { throw Failure("No speech detected. Check the audio and track mute settings.") }
    let srt = cues.enumerated().map { i,c in
        "\(i+1)\n\(timestamp(c.start)) --> \(timestamp(c.end))\n\(c.line)\n"
    }.joined(separator:"\n")
    let txt = cues.map { $0.line.replacingOccurrences(of:"\n",with:" ") }.joined(separator:"\n")
    try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
    try JSONEncoder().encode(words).write(to:folder.appendingPathComponent("Words.json"),options:.atomic)
    try (txt+"\n").write(to:folder.appendingPathComponent("Transcript.txt"),atomically:true,encoding:.utf8)
    try srt.write(to:folder.appendingPathComponent("Persian.srt"),atomically:true,encoding:.utf8)
    print(100)
}

@main struct Runner {
    static func main() async {
        do {
            guard CommandLine.arguments.count == 3 else { throw Failure("Usage: recognize MEDIA OUTPUT_DIRECTORY") }
            try await recognize(input:URL(fileURLWithPath:CommandLine.arguments[1]),folder:URL(fileURLWithPath:CommandLine.arguments[2]))
        } catch { fputs(error.localizedDescription+"\n",stderr); exit(1) }
    }
}
