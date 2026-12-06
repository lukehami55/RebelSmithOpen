"""Create private street comparison strips and a contact sheet with Pillow."""
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def font(size, bold=False):
    for name in ("segoeuib.ttf" if bold else "segoeui.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def wrap(draw, line, face, limit):
    lines = [""]
    for word in line.split():
        candidate = f"{lines[-1]} {word}".strip()
        if lines[-1] and draw.textlength(candidate, font=face) > limit:
            lines.append(word)
        else:
            lines[-1] = candidate
    return lines


def pose_text(camera):
    return (
        f"{camera['lat']:.6f}, {camera['lon']:.6f}  |  "
        f"{camera['heading']:g}°  |  pitch {camera.get('pitch', 0):g}°"
    )


def paint_aerial(sheet, draw, photo, left, top, width, height, camera, size_m, face):
    square = ImageOps.contain(photo.convert("RGB"), (width, height), Image.Resampling.LANCZOS)
    x = left + (width - square.width) // 2
    y = top + (height - square.height) // 2
    sheet.paste(square, (x, y))
    cx, cy = x + square.width // 2, y + square.height // 2
    angle = math.radians(camera["heading"])
    dx, dy = math.sin(angle), -math.cos(angle)
    tip = (cx + 48 * dx, cy + 48 * dy)
    draw.line((cx, cy, *tip), fill="#151d22", width=8)
    draw.line((cx, cy, *tip), fill="#f8ec79", width=4)
    draw.polygon([tip, (tip[0] - 13 * dx - 6 * dy, tip[1] - 13 * dy + 6 * dx),
                  (tip[0] - 13 * dx + 6 * dy, tip[1] - 13 * dy - 6 * dx)], fill="#f8ec79")
    draw.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill="#f8ec79", outline="#151d22", width=2)
    draw.text((x + 9, y + square.height - 25), f"North up  |  {size_m:g} m across", font=face,
              fill="#ffffff", stroke_width=2, stroke_fill="#142021")


def build_sheet(site, round_dir, deployed_dir, tag_mode, naip_dates, alt_mode="tags"):
    audit = round_dir.parent
    sources = [("REAL", audit / "real", ""), ("DEPLOYED", deployed_dir, ""), ("NEW", round_dir, "")]
    if tag_mode:
        sources.append(("NEW+" + alt_mode, round_dir, "-" + alt_mode))

    width, height, gutter = 800, 450, 12
    title_top, cols_top, image_top = 14, 88, 148
    sheet = Image.new("RGB", (len(sources) * (width + gutter) + gutter, image_top + height + gutter), "#162128")
    draw = ImageDraw.Draw(sheet)
    title, label, small = font(24, True), font(19, True), font(15)
    draw.text((gutter, title_top), site["name"], font=title, fill="#f2f6f7")
    draw.text((gutter, title_top + 37), site["note"], font=small, fill="#bcccd3")

    real = read_json(audit / "real" / f"{site['id']}.json")
    expected = real["camera"] if real.get("ok") else {
        "lat": site["lat"], "lon": site["lon"], "heading": site["heading"],
        "pitch": site.get("pitch", 0), "height": site.get("height", 1.7),
    }
    for i, (column, directory, suffix) in enumerate(sources):
        left = gutter + i * (width + gutter)
        stem = f"{site['id']}{suffix}"
        meta = read_json(directory / f"{stem}.json")
        pose = meta.get("camera", expected)
        draw.text((left, cols_top), column, font=label, fill="#f2f6f7")
        info = pose_text(pose)
        if column == "REAL":
            if meta.get("ok"):
                info += f"  |  {meta.get('source', 'Google Maps Street View')}"
                if meta.get("captureDate"):
                    info += f"  |  {meta['captureDate']}"
                if meta.get("distanceM") is not None:
                    info += f"  |  {meta['distanceM']:g} m from site"
            else:
                aerial = read_json(audit / "aerial" / f"{stem}.json")
                if aerial.get("ok"):
                    dates = sorted({tile["date"] for tile in naip_dates.get(stem, {}).get("tiles", [])})
                    date_text = f"  |  {', '.join(dates)} at site center" if dates else ""
                    draw.text((left, cols_top + 28), "Street-level view unavailable  |  USGS NAIP" + date_text, font=small, fill="#bcccd3")
                    draw.rectangle((left, image_top, left + width - 1, image_top + height - 1), fill="#263842")
                    try:
                        with Image.open(audit / "aerial" / f"{stem}.png") as photo:
                            paint_aerial(sheet, draw, photo, left, image_top, width, height, expected, aerial["widthM"], small)
                        continue
                    except OSError:
                        pass
        else:
            info += f"  |  {pose['height']:g} m AGL"
            if meta.get("pose", {}).get("hour") is not None:
                info += f"  |  hour {meta['pose']['hour']:g}"
            if meta.get("blockExports"):
                info += "  |  NAIP mosaic control"
            if meta.get("ok") and not meta.get("settled"):
                info += "  |  did not settle"
            if (meta.get("scene") or {}).get("localTile") is False:
                info += "  |  camera tile missing"
            if meta.get("ok") and pose != expected:
                info += "  |  camera differs"
        draw.text((left, cols_top + 28), info, font=small, fill="#bcccd3")
        try:
            if not meta.get("ok"):
                raise OSError
            with Image.open(directory / f"{stem}.png") as image:
                sheet.paste(ImageOps.fit(image.convert("RGB"), (width, height), Image.Resampling.LANCZOS), (left, image_top))
        except OSError:
            draw.rectangle((left, image_top, left + width - 1, image_top + height - 1), fill="#263842")
            draw.text((left + 20, image_top + 24), "Capture unavailable", font=label, fill="#e9eef1")
            for row, line in enumerate(wrap(draw, meta.get("reason") or "No screenshot saved for this view", small, width - 40)):
                draw.text((left + 20, image_top + 58 + 22 * row), line, font=small, fill="#bcccd3")
    return sheet


def main(round_dir, deployed_dir):
    audit = round_dir.parent
    repo = audit.parent.parent
    sites = json.loads((repo / "tools/look/street-sites.json").read_text(encoding="utf-8"))
    manifest = read_json(round_dir / "run.json")
    tag_mode = bool(manifest.get("tagMode")) and manifest.get("altMode") != "old"
    alt_mode = manifest.get("altMode") or "tags"
    naip_dates = read_json(audit / "aerial" / "acquisition-dates.json")
    output = audit / "sheets" / round_dir.name
    output.mkdir(parents=True, exist_ok=True)
    thumbs = []
    for site in sites:
        sheet = build_sheet(site, round_dir, deployed_dir, tag_mode, naip_dates, alt_mode)
        sheet.save(output / f"{site['id']}.jpg", quality=90)
        sheet.thumbnail((760, 190), Image.Resampling.LANCZOS)
        thumbs.append((site["name"], sheet))
    cols, margin = 3, 12
    tile_w, tile_h = max(t.width for _, t in thumbs), max(t.height for _, t in thumbs) + 27
    rows = (len(thumbs) + cols - 1) // cols
    contact = Image.new("RGB", (cols * (tile_w + margin) + margin, rows * (tile_h + margin) + margin), "#101a20")
    draw = ImageDraw.Draw(contact)
    title = font(17, True)
    for i, (name, thumb) in enumerate(thumbs):
        x, y = i % cols, i // cols
        left, top = margin + x * (tile_w + margin), margin + y * (tile_h + margin)
        draw.text((left, top), name, fill="#f2f6f7", font=title)
        contact.paste(thumb, (left, top + 27))
    contact.save(output / "index.jpg", quality=90)
    print(output)


if __name__ == "__main__":
    round_dir = Path(sys.argv[1]).resolve()
    deployed_dir = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else round_dir.parent / "deployed"
    main(round_dir, deployed_dir)
