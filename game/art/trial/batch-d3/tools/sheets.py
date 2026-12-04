"""Evidence images for review (presentation only; nothing here becomes game art).
usage: python sheets.py <frames_dir> <out_dir>
Writes: contact-16.png (left-facing, as packed), contact-16.mirrored.png (as the game shows it facing right),
d2-vs-d3.png, e1-<pos>.1x.png / e1-<pos>.3x.png composites, strips (rear->stomp->idle0, low->charge->idle1),
and animated GIFs at full speed and 0.25x.
"""
import sys
sys.path.insert(0, sys.path[0])
from d3lib import *

E1 = ROOT + '/game/public/art/trial/environment-e1/thanh-moc-arena-e1-3x.png'
BG = (70, 96, 88)


def flat(rgba, bg=BG):
    out = np.zeros(rgba.shape[:2] + (3,), np.uint8); out[:] = bg
    a = rgba[..., 3] > 0
    out[a] = rgba[a, :3]
    return out


def label(img, text):
    try:
        from PIL import ImageDraw
        d = ImageDraw.Draw(img)
        d.rectangle((0, 0, 8 * len(text) + 6, 14), fill=(0, 0, 0))
        d.text((3, 1), text, fill=(255, 255, 255))
    except Exception:
        pass
    return img


def grid(frames, keys, cols=4, mirror_it=False, scale=1):
    W, H = 400 * scale, 270 * scale
    sheet = Image.new('RGB', (cols * W, ((len(keys) + cols - 1) // cols) * H), BG)
    for i, k in enumerate(keys):
        f = frames[k][:, ::-1] if mirror_it else frames[k]
        im = Image.fromarray(flat(f))
        # baseline guide row 269
        if scale != 1:
            im = im.resize((W, H), Image.NEAREST)
        sheet.paste(label(im, k), ((i % cols) * W, (i // cols) * H))
    return sheet


def e1_composite(frame_pack, camera, boss_x, scale):
    """Left-facing fight: displayed = pack. Plate covers world 300..980 at 3x. View 480x270, feet row 269 -> view y 213."""
    plate = Image.open(E1).convert('RGB')
    c0 = (camera - 300) * 3
    view3 = plate.crop((c0, 0, c0 + 1440, 810))
    cell_x = boss_x - 200 - camera      # view x of the cell's left edge
    cell_y = 213 - 269                  # view y of cell row 0
    if scale == 3:
        bg = np.array(view3)
        up = np.repeat(np.repeat(frame_pack, 3, 0), 3, 1)
        ox, oy = cell_x * 3, cell_y * 3
    else:
        bg = np.array(view3.resize((480, 270), Image.BOX))
        up = frame_pack
        ox, oy = cell_x, cell_y
    a = up[..., 3] > 0
    ys, xs = np.nonzero(a)
    ty, tx = ys + oy, xs + ox
    ok = (ty >= 0) & (ty < bg.shape[0]) & (tx >= 0) & (tx < bg.shape[1])
    bg[ty[ok], tx[ok]] = up[ys[ok], xs[ok], :3]
    return Image.fromarray(bg)


def main(fdir, odir):
    os.makedirs(odir, exist_ok=True)
    F = {k: load_rgba(f'{fdir}/{k}.png') for k in KEYS}
    D2 = {k: load_rgba(f'{D2F}/{k}.png') for k in KEYS}
    grid(F, KEYS).save(f'{odir}/contact-16.png', optimize=True)
    grid(F, KEYS, mirror_it=True).save(f'{odir}/contact-16.mirrored.png', optimize=True)
    # D2 vs D3: rows of pairs
    pairs = Image.new('RGB', (800, 270 * 16), BG)
    for i, k in enumerate(KEYS):
        pairs.paste(label(Image.fromarray(flat(D2[k])), 'D2 ' + k), (0, 270 * i))
        pairs.paste(label(Image.fromarray(flat(F[k])), 'D3 ' + k), (400, 270 * i))
    pairs.save(f'{odir}/d2-vs-d3.png', optimize=True)
    # E1 composites: typical fight position (boss at world 700), camera at both ends of the plate's range used by the packet
    for name, cam, bx in (('left-end', 300, 620), ('right-end', 480, 760)):
        for k in ('mg_idle0', 'mg_rear', 'mg_stomp', 'mg_charge', 'mg_bleed'):
            e1_composite(F[k], cam, bx, 1).save(f'{odir}/e1-{name}-{k}.1x.png', optimize=True)
        e1_composite(F['mg_idle0'], cam, bx, 3).save(f'{odir}/e1-{name}-mg_idle0.3x.png', optimize=True)
    for k in ('mg_rear', 'mg_stomp', 'mg_charge', 'mg_bleed', 'mg_walk0'):
        e1_composite(F[k], 300, 620, 3).save(f'{odir}/e1-left-end-{k}.3x.png', optimize=True)
    # all 16 at 1x on E1 in one sheet
    s = Image.new('RGB', (480 * 4, 270 * 4))
    for i, k in enumerate(KEYS):
        s.paste(label(e1_composite(F[k], 300, 620, 1), k), ((i % 4) * 480, (i // 4) * 270))
    s.save(f'{odir}/e1-left-end-all16.1x.png', optimize=True)
    # strips + gifs
    seqs = {'roots': [('mg_rear', 650), ('mg_stomp', 200), ('mg_idle0', 700)],
            'charge': [('mg_low', 850), ('mg_charge', 900), ('mg_idle1', 900)],
            'walk': [('mg_walk0', 130), ('mg_walk1', 130), ('mg_walk2', 130), ('mg_walk3', 130)],
            'idle': [('mg_idle0', 320), ('mg_idle1', 320)],
            'bleed': [('mg_idle0', 600), ('mg_bleed', 1100), ('mg_idle0', 900)]}
    for nm, seq in seqs.items():
        strip = Image.new('RGB', (400 * len(seq), 270), BG)
        for i, (k, _) in enumerate(seq):
            strip.paste(label(Image.fromarray(flat(F[k])), k), (400 * i, 0))
        strip.save(f'{odir}/strip-{nm}.png', optimize=True)
        for spd, tag in ((1, 'full'), (4, 'quarter')):
            ims = [Image.fromarray(flat(F[k])) for k, _ in seq]
            ims[0].save(f'{odir}/anim-{nm}.{tag}.gif', save_all=True, append_images=ims[1:],
                        duration=[ms * spd for _, ms in seq], loop=0, disposal=1)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
