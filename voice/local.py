"""Optional local audio tools. Bring compatible runtimes and authorized models."""
import argparse
from pathlib import Path
import subprocess
import sys
import wave


def synthesize(engine, model, text, output):
    if engine == 'piper':
        subprocess.run(['piper', '--model', str(model), '--output_file', str(output)],
                       input=text+'\n', encoding='utf-8', check=True, timeout=120)
        return
    import sherpa_onnx as so
    import numpy as np
    vits = so.OfflineTtsVitsModelConfig(
        model=str(model), tokens=str(model.parent/'tokens.txt'),
        data_dir=str(model.parent/'espeak-ng-data'))
    config = so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=vits, num_threads=2))
    audio = so.OfflineTts(config).generate(text, sid=0, speed=1.0)
    with wave.open(str(output), 'wb') as wav:
        wav.setparams((1, 2, int(audio.sample_rate), 0, 'NONE', 'not compressed'))
        wav.writeframes((np.clip(audio.samples, -1, 1)*32767).astype('<i2').tobytes())


def embedding(model, audio):
    import sherpa_onnx as so
    import numpy as np
    with wave.open(str(audio), 'rb') as wav:
        if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (1, 2, 16000):
            raise ValueError('Cần WAV mono PCM16 16 kHz')
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype='<i2').astype('float32')/32768
    ext = so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(model=str(model)))
    stream = ext.create_stream()
    stream.accept_waveform(16000, samples)
    stream.input_finished()
    if not ext.is_ready(stream):
        raise ValueError('Đoạn âm thanh quá ngắn')
    return np.asarray(ext.compute(stream))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=['piper', 'sherpa', 'cam', 'gip'])
    parser.add_argument('model', type=Path)
    parser.add_argument('input', help='Văn bản cho TTS hoặc đường dẫn WAV cho CAM++ và Gipformer')
    parser.add_argument('--out', type=Path, default=Path('speech.wav'))
    parser.add_argument('--infer-script', type=Path)
    parser.add_argument('--noncommercial', action='store_true')
    args = parser.parse_args()
    if args.engine == 'gip':
        if not args.noncommercial or not args.infer_script:
            parser.error('Gipformer 1.0 cần --noncommercial và --infer-script từ dự án gốc')
        subprocess.run([sys.executable, str(args.infer_script.resolve()), '--version', '1',
                        '--audio', str(Path(args.input).resolve()), '--model-dir', str(args.model.resolve())],
                       check=True, timeout=300)
    elif args.engine == 'cam':
        import numpy as np
        if args.out.suffix != '.npy':
            parser.error('CAM++ cần --out vector.npy')
        np.save(args.out, embedding(args.model, args.input), allow_pickle=False)
    else:
        synthesize(args.engine, args.model, args.input, args.out)


if __name__ == '__main__':
    main()
