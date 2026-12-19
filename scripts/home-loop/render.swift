// Offline only. Pipe the sRGB RGBA frames into ffmpeg, see render.sh.
// Geodesics and the distant sky are static, so integrate them once per subpixel.
import Foundation
import Metal

let args = CommandLine.arguments
let width = Int(args[1])!, height = Int(args[2])!, frames = Int(args[3])!
let offset = args.count > 4 ? Int(args[4])! : 0
let count = args.count > 5 ? Int(args[5])! : frames
let gpu = MTLCreateSystemDefaultDevice()!
let queue = gpu.makeCommandQueue()!
let source = try String(contentsOfFile: "scripts/home-loop/accretion.metal", encoding: .utf8)
let library = try gpu.makeLibrary(source: source, options: nil)
let grid = MTLSize(width: width, height: height, depth: 1)
let pixels = width * height
let lookup = gpu.makeBuffer(length: frames == 0 ? 32 : pixels * 4 * 32, options: .storageModePrivate)!
let light = gpu.makeBuffer(length: frames == 0 ? 8 : pixels * 8, options: .storageModePrivate)!
let rgba = gpu.makeBuffer(length: pixels * 4, options: .storageModeShared)!
let kernels = try (frames == 0 ? ["panorama"] : ["trace", "emit", "expose"]).map {
    try gpu.makeComputePipelineState(function: library.makeFunction(name: $0)!)
}

func render(_ index: Int) {
    let cmd = queue.makeCommandBuffer()!
    var phase = Float((index + offset) % max(frames, 1)) / Float(max(frames, 1))
    for kernel in kernels.dropFirst(index == 0 ? 0 : 1) {
        let enc = cmd.makeComputeCommandEncoder()!
        enc.setComputePipelineState(kernel)
        enc.setBuffer(lookup, offset: 0, index: 0)
        enc.setBuffer(light, offset: 0, index: 1)
        enc.setBuffer(rgba, offset: 0, index: 2)
        enc.setBytes(&phase, length: 4, index: 3)
        enc.dispatchThreads(grid, threadsPerThreadgroup: MTLSize(width: 16, height: 8, depth: 1))
        enc.endEncoding()
    }
    cmd.commit()
    cmd.waitUntilCompleted()
    if let error = cmd.error { fatalError(error.localizedDescription) }
    FileHandle.standardOutput.write(Data(bytesNoCopy: rgba.contents(), count: pixels * 4, deallocator: .none))
}
for i in 0..<count { autoreleasepool { render(i) } }
