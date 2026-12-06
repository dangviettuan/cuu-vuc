#!/usr/bin/env python3
import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / 'game/art/trial/batch-d3/tools'))
import validate_c2 as validator


def frame_for(key):
    image = Image.new('RGBA', (400, 270), (0, 0, 0, 0))
    px = image.load()
    px[300, 72 if key == 'mg_rear' else 100] = (100, 120, 80, 255)
    # Two planted hind hoof spans in right-facing texture coordinates.
    for x0, x1 in ((203, 237), (248, 271)):
        for x in range(x0, x1 + 1):
            px[x, 269] = (100, 120, 80, 255)
    if key == 'mg_rear':
        for y in range(180, 221):
            for x in range(100, 121):
                px[x, y] = (100, 120, 80, 255)
    if key == 'mg_stomp':
        for x in range(100, 121):
            px[x, 269] = (100, 120, 80, 255)
    return image


class ValidateC2Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.frames = self.root / 'frames'
        self.frames.mkdir()
        for key in validator.KEYS:
            frame_for(key).save(self.frames / f'{key}.png')

    def tearDown(self):
        self.temp.cleanup()

    def test_valid_frame_set_passes_mechanical_gates(self):
        result = validator.validate(self.frames)
        self.assertEqual(result['overall'], 'BLOCKED')  # no provenance is never reported as passed
        self.assertEqual(result['mechanical_failures'], [])
        self.assertTrue(result['blockers'])

    def test_missing_and_extra_keys_are_reported(self):
        (self.frames / 'mg_bow.png').unlink()
        frame_for('mg_idle0').save(self.frames / 'extra.png')
        result = validator.validate(self.frames)
        self.assertIn('mg_bow', result['missing_keys'])
        self.assertEqual(result['unexpected_keys'], ['extra'])

    def test_invalid_alpha_and_ground_fail(self):
        bad_alpha = frame_for('mg_idle0')
        bad_alpha.putpixel((50, 50), (10, 10, 10, 128))
        for x in range(400):
            if bad_alpha.getpixel((x, 269))[3]:
                bad_alpha.putpixel((x, 269), (0, 0, 0, 0))
        bad_alpha.putpixel((10, 268), (40, 50, 60, 255))
        bad_alpha.save(self.frames / 'mg_idle0.png')
        errors = validator.validate(self.frames)['frames']['mg_idle0']['failures']
        self.assertTrue(any('binary' in item for item in errors))
        self.assertTrue(any('ground baseline' in item for item in errors))

    def test_reserved_red_fails(self):
        image = frame_for('mg_idle0')
        image.putpixel((50, 50), (200, 50, 60, 255))
        image.save(self.frames / 'mg_idle0.png')
        errors = validator.validate(self.frames)['frames']['mg_idle0']['failures']
        self.assertTrue(any('reserved #C8323C' in item for item in errors))

    def test_mask_preservation_and_outside_change(self):
        base = self.root / 'base.png'
        candidate = self.root / 'candidate.png'
        mask = self.root / 'mg_low.png'
        original = frame_for('mg_idle0')
        original.save(base)
        original.save(candidate)
        m = Image.new('L', (400, 270), 0)
        m.putpixel((20, 20), 255)
        m.save(mask)
        self.assertEqual(validator.check_mask_preservation('mg_low', candidate, base, mask), [])
        changed = Image.open(candidate).convert('RGBA')
        changed.putpixel((30, 30), (1, 2, 3, 255))
        changed.save(candidate)
        self.assertTrue(validator.check_mask_preservation('mg_low', candidate, base, mask))

    def test_missing_hand_mask_fails_closed(self):
        result = validator.validate(self.frames, self.root, self.root / 'no-masks')
        failures = result['mask_preservation']['mg_low']['failures']
        self.assertTrue(any('missing hand-authored mask' in item for item in failures))

    def test_provenance_hash_mismatch_fails(self):
        sidecar = self.frames / 'mg_idle0.provenance.json'
        sidecar.write_text(json.dumps({'sha256': '0' * 64}))
        result = validator.validate(self.frames)
        self.assertTrue(any('mg_idle0: provenance hash mismatch' in item
                            for item in result['mechanical_failures']))

    def test_matching_hash_does_not_pass_source_provenance_gate(self):
        image_path = self.frames / 'mg_idle0.png'
        import hashlib
        digest = hashlib.sha256(image_path.read_bytes()).hexdigest()
        (self.frames / 'mg_idle0.provenance.json').write_text(json.dumps({'sha256': digest}))
        result = validator.validate(self.frames)
        item = result['provenance']['mg_idle0']
        self.assertEqual(item['content_hash_status'], 'verified')
        self.assertEqual(item['source_provenance_status'], 'human_review_required')
        self.assertIn('source_review_pending', item['status'])

    def test_rear_and_stomp_geometry_checks(self):
        rear = frame_for('mg_rear')
        stomp = frame_for('mg_stomp')
        self.assertEqual(validator.pose_checks('mg_rear', rear), [])
        self.assertEqual(validator.pose_checks('mg_stomp', stomp), [])
        # Removing the rear's forelimb lift and the stomp's impact contact fails.
        for y in range(180, 221):
            for x in range(100, 121):
                rear.putpixel((x, y), (0, 0, 0, 0))
        for x in range(100, 121):
            stomp.putpixel((x, 269), (0, 0, 0, 0))
        self.assertTrue(validator.pose_checks('mg_rear', rear))
        self.assertTrue(validator.pose_checks('mg_stomp', stomp))


if __name__ == '__main__':
    unittest.main()
