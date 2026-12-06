#!/usr/bin/env python3
"""Read-only mechanical checks for a Mộc Giác Cycle 2 frame directory.

Visual anatomy, antler topology, palette quality, and action continuity remain
independent review gates. This tool never edits source frames or builds atlases.
"""
from __future__ import annotations

import argparse
import colorsys
import hashlib
import json
import math
from pathlib import Path
from typing import Any

from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
try:
    import d3lib  # type: ignore
    KEYS = tuple(d3lib.KEYS)
except Exception:
    # Permit dependency-free structural checks on machines without NumPy.
    KEYS = ('mg_idle0', 'mg_idle1', 'mg_walk0', 'mg_walk1', 'mg_walk2', 'mg_walk3',
            'mg_low', 'mg_sweep', 'mg_rear', 'mg_stomp', 'mg_charge', 'mg_bleed',
            'mg_bow', 'mg_hurt', 'mg_stun', 'mg_down')

KEEP_KEYS = ('mg_idle0', 'mg_idle1', 'mg_walk0', 'mg_walk1', 'mg_walk2', 'mg_walk3',
             'mg_low', 'mg_sweep', 'mg_bow', 'mg_hurt', 'mg_stun', 'mg_down')
RESERVED = (0xC8, 0x32, 0x3C)


def _rgba(path: Path) -> Image.Image:
    with Image.open(path) as source:
        if source.mode != 'RGBA':
            raise ValueError(f'expected RGBA, got {source.mode}')
        return source.copy()


def _alpha_rows(image: Image.Image) -> tuple[list[list[int]], list[list[tuple[int, int, int, int]]]]:
    px = image.load()
    w, h = image.size
    rows = [[px[x, y][3] for x in range(w)] for y in range(h)]
    rgba = [[px[x, y] for x in range(w)] for y in range(h)]
    return rows, rgba


def _red_counts(rgba: list[list[tuple[int, int, int, int]]]) -> tuple[int, int]:
    reserved = saturated = 0
    for row in rgba:
        for r, g, b, a in row:
            if a == 0:
                continue
            if math.dist((r, g, b), RESERVED) <= 24:
                reserved += 1
            h, _s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            degrees = h * 360
            if v * 255 > 60 and (degrees >= 345 or degrees <= 15) and _s >= 0.55:
                saturated += 1
    return reserved, saturated


def _spans(xs: list[int]) -> list[tuple[int, int]]:
    if not xs:
        return []
    out: list[tuple[int, int]] = []
    start = previous = xs[0]
    for x in xs[1:]:
        if x > previous + 1:
            out.append((start, previous))
            start = x
        previous = x
    out.append((start, previous))
    return out


def pose_checks(key: str, image: Image.Image) -> list[str]:
    """Return hard packet geometry failures; visual reading is never inferred."""
    failures: list[str] = []
    alpha, _ = _alpha_rows(image)
    w, h = image.size
    occupied = [(x, y) for y in range(h) for x in range(w) if alpha[y][x] > 0]
    if not occupied:
        return ['empty sprite']
    # Packet measurements are specified in right-facing texture coordinates;
    # the packed/source frames face left, so mirror x for measurements.
    tex = {(w - 1 - x, y) for x, y in occupied}
    top = min(y for _x, y in tex)
    bottom = max(y for _x, y in tex)
    row269 = _spans(sorted(x for x, y in tex if y == 269))
    if bottom != 269:
        failures.append('ground baseline must end on row 269')
    if key == 'mg_rear':
        if top < 65:
            failures.append(f'top row {top} is above hard limit 65')
        fore = [y for x, y in tex if 200 <= x <= 320 and y >= 120]
        if not fore or max(fore) > 229:
            failures.append('forehooves must be lifted to row 229 or higher')
        hind = [(a, b) for a, b in row269 if b < 200 and b - a + 1 >= 4]
        if len(hind) != 2:
            failures.append('expected two planted hind-hoof spans below texture x=200')
    elif key == 'mg_stomp':
        if top < 95:
            failures.append(f'top row {top} is above head-down target 95')
        near_fore_contact = any(a <= 300 and b >= 270 for a, b in row269)
        if not near_fore_contact:
            failures.append('near forehoof must contact ground within texture x=270..300')
    return failures


def check_mask_preservation(key: str, candidate_path: Path, baseline_path: Path,
                            mask_path: Path) -> list[str]:
    errors: list[str] = []
    try:
        candidate = _rgba(candidate_path)
        baseline = _rgba(baseline_path)
        with Image.open(mask_path) as m:
            mask = m.convert('L')
            if mask.size != (400, 270):
                return ['mask must be 400x270']
            mask_values = set(mask.tobytes())
            if not mask_values or not mask_values <= {0, 255}:
                return ['mask must be binary (0/255)']
    except (OSError, ValueError) as exc:
        return [f'invalid candidate/baseline/mask: {exc}']
    if candidate.size != (400, 270) or baseline.size != (400, 270):
        return ['candidate and baseline must both be 400x270']
    cp, bp, mp = candidate.load(), baseline.load(), mask.load()
    changed = 0
    for y in range(270):
        for x in range(400):
            if mp[x, y] == 0 and cp[x, y] != bp[x, y]:
                changed += 1
    if changed:
        errors.append(f'{changed} pixels changed outside approved mask for {key}')
    return errors


def _declared_hash(data: Any) -> str | None:
    if isinstance(data, dict):
        for name in ('image_sha256', 'frame_sha256', 'output_sha256'):
            value = data.get(name)
            if isinstance(value, str):
                return value
        candidate = data.get('candidate')
        if isinstance(candidate, dict) and isinstance(candidate.get('sha256'), str):
            return candidate['sha256']
        if isinstance(data.get('sha256'), str):
            return data['sha256']
    return None


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def validate(frames_dir: Path, baseline_dir: Path | None = None,
             mask_dir: Path | None = None,
             provenance_dir: Path | None = None) -> dict[str, Any]:
    pngs = {p.stem: p for p in frames_dir.glob('*.png')}
    missing = sorted(set(KEYS) - pngs.keys())
    unexpected = sorted(pngs.keys() - set(KEYS))
    report: dict[str, Any] = {
        'frames_dir': str(frames_dir), 'required_keys': list(KEYS),
        'missing_keys': missing, 'unexpected_keys': unexpected,
        'frames': {}, 'mask_preservation': {}, 'provenance': {},
        'mechanical_failures': [], 'blockers': [],
        'visual_review_required': ['silhouette/anatomy', 'antler topology and side assignment',
                                   'pose readability', 'rear-to-stomp continuity'],
    }
    for key, path in sorted(pngs.items()):
        errors: list[str] = []
        try:
            image = _rgba(path)
        except (OSError, ValueError) as exc:
            report['frames'][key] = {'path': str(path), 'failures': [str(exc)]}
            report['mechanical_failures'].append(f'{key}: invalid PNG: {exc}')
            continue
        alpha, rgba = _alpha_rows(image)
        values = {a for row in alpha for a in row}
        if image.size != (400, 270):
            errors.append(f'expected 400x270, got {image.size}')
        if not any(a for row in alpha for a in row):
            errors.append('frame is empty')
        if not values <= {0, 255}:
            errors.append('alpha must be binary 0/255')
        if any(rgba[y][x][:3] != (0, 0, 0) for y in range(image.height)
               for x in range(image.width) if rgba[y][x][3] == 0):
            errors.append('transparent RGB must be zero')
        opaque = [(x, y) for y in range(image.height) for x in range(image.width)
                  if alpha[y][x] > 0]
        bounds = [min(x for x, _y in opaque), min(y for _x, y in opaque),
                  max(x for x, _y in opaque), max(y for _x, y in opaque)] if opaque else None
        if bounds and (bounds[0] < 0 or bounds[1] < 0 or bounds[2] >= 400 or bounds[3] >= 270):
            errors.append('opaque pixels outside 400x270 cell')
        if bounds and bounds[3] != 269:
            errors.append(f'ground baseline must end on row 269 (got {bounds[3]})')
        reserved, saturated = _red_counts(rgba)
        if reserved:
            errors.append(f'{reserved} pixels within 24 of reserved #C8323C')
        if key in ('mg_rear', 'mg_stomp'):
            errors.extend(pose_checks(key, image))
        report['frames'][key] = {'path': str(path), 'sha256': _sha256(path),
                                 'size': list(image.size), 'bounds_xyxy': bounds,
                                 'reserved_red_pixels': reserved,
                                 'saturated_red_pixels': saturated,
                                 'saturated_red_note': 'diagnostic only; hue classification can include dark bark/soil colors',
                                 'failures': errors}
        report['mechanical_failures'].extend(f'{key}: {err}' for err in errors)

        if baseline_dir is not None or mask_dir is not None:
            if baseline_dir is None or mask_dir is None:
                mask_errors = ['both --baseline-dir and --mask-dir are required']
            elif key not in KEEP_KEYS:
                mask_errors = []
            else:
                baseline = baseline_dir / f'{key}.png'
                mask = mask_dir / f'{key}.png'
                if not mask.is_file():
                    mask_errors = [f'missing hand-authored mask: {mask}']
                elif not baseline.is_file():
                    mask_errors = [f'missing baseline frame: {baseline}']
                else:
                    mask_errors = check_mask_preservation(key, path, baseline, mask)
            report['mask_preservation'][key] = {'failures': mask_errors}
            report['mechanical_failures'].extend(f'{key}: mask preservation: {e}' for e in mask_errors)

        prov_root = provenance_dir or frames_dir
        sidecars = (prov_root / f'{key}.provenance.json', prov_root / f'{key}.json')
        sidecar = next((p for p in sidecars if p.is_file()), None)
        if sidecar is None:
            report['provenance'][key] = {'status': 'unknown', 'sidecar': None}
            report['blockers'].append(f'{key}: provenance sidecar absent/unknown')
        else:
            try:
                data = json.loads(sidecar.read_text())
                declared = _declared_hash(data)
            except (OSError, json.JSONDecodeError) as exc:
                declared = None
                data = {'error': str(exc)}
            actual = _sha256(path)
            hash_status = 'verified' if declared == actual else 'failed' if declared else 'unknown'
            status = ('content_hash_verified_source_review_pending' if hash_status == 'verified'
                      else 'content_hash_failed' if hash_status == 'failed'
                      else 'source_unknown')
            report['provenance'][key] = {'status': status, 'sidecar': str(sidecar),
                                         'content_hash_status': hash_status,
                                         'source_provenance_status': 'human_review_required',
                                         'declared_sha256': declared, 'actual_sha256': actual}
            if hash_status == 'failed':
                report['mechanical_failures'].append(f'{key}: provenance hash mismatch')
            elif hash_status == 'unknown':
                report['blockers'].append(f'{key}: provenance sidecar lacks a recognized image hash')
            report['blockers'].append(f'{key}: confirm source origin/model/license/input provenance')
    report['overall'] = ('FAIL' if report['mechanical_failures'] else
                         'BLOCKED' if missing or unexpected or report['blockers'] else 'PASS')
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--frames-dir', type=Path, required=True)
    parser.add_argument('--report', type=Path, required=True)
    parser.add_argument('--baseline-dir', type=Path)
    parser.add_argument('--mask-dir', type=Path)
    parser.add_argument('--provenance-dir', type=Path)
    args = parser.parse_args()
    result = validate(args.frames_dir, args.baseline_dir, args.mask_dir, args.provenance_dir)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps({'overall': result['overall'], 'missing': result['missing_keys'],
                      'unexpected': result['unexpected_keys'],
                      'mechanical_failures': result['mechanical_failures'],
                      'blockers': result['blockers']}, indent=2))
    return 0 if result['overall'] == 'PASS' else 1


if __name__ == '__main__':
    raise SystemExit(main())
