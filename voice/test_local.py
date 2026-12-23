import unittest
from unittest.mock import patch
import sys
import local


class VoiceTest(unittest.TestCase):
    @patch('local.subprocess.run')
    def test_piper(self, run):
        local.synthesize('piper', 'vi.onnx', 'Rẽ phải', 'turn.wav')
        self.assertEqual(run.call_args.kwargs['input'], 'Rẽ phải\n')
        self.assertEqual(run.call_args.args[0][-1], 'turn.wav')

    @patch('local.subprocess.run')
    def test_gip_optin(self, run):
        with patch.object(sys, 'argv', ['local.py', 'gip', 'model', 'audio.wav', '--infer-script', 'infer_onnx.py']):
            with self.assertRaises(SystemExit), patch('sys.stderr'):
                local.main()
            run.assert_not_called()
            sys.argv.append('--noncommercial')
            local.main()
            self.assertIn('--model-dir', run.call_args.args[0])


if __name__ == '__main__':
    unittest.main()
