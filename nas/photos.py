"""Optional read-only photo archive mapped to one explicitly configured directory."""
import io
import os
import threading
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tif', '.tiff'}
MAX_PAGE = 100
PREVIEWS = threading.BoundedSemaphore(2)


def root_dir(mount):
    value = os.environ.get('MY_PHOTOS_ROOT', '')
    if not value:
        raise ValueError('photos_not_configured')
    if not os.path.ismount(mount):
        raise ValueError('disk_unavailable')
    base = Path(mount).resolve(strict=True)
    root = Path(value).resolve(strict=True)
    if root == base or base not in root.parents or not root.is_dir():
        raise ValueError('invalid_photo_root')
    return root


def resolve_path(root, relative):
    path = root
    if relative:
        for part in relative.split('/'):
            if not part or part.startswith('.') or '\\' in part or '\x00' in part:
                raise ValueError('invalid_path')
            path /= part
            if path.is_symlink():
                raise ValueError('invalid_path')
    path = path.resolve(strict=True)
    if path != root and root not in path.parents:
        raise ValueError('invalid_path')
    return path


def list_folder(root, relative, offset=0):
    path = resolve_path(root, relative)
    if not path.is_dir():
        raise ValueError('invalid_path')
    entries = []
    for child in path.iterdir():
        if child.name.startswith('.') or child.is_symlink() or '\\' in child.name:
            continue
        if child.is_dir():
            kind = 'folder'
        elif child.is_file() and child.suffix.lower() in EXTENSIONS:
            kind = 'image'
        else:
            continue
        entries.append({'name': child.name, 'path': child.relative_to(root).as_posix(), 'kind': kind})
    entries.sort(key=lambda e: (e['kind'] != 'folder', e['name'].casefold(), e['name']))
    return {'version': 1, 'items': entries[offset:offset+MAX_PAGE], 'next': offset+MAX_PAGE if len(entries)>offset+MAX_PAGE else None}


def preview(root, relative, large=False):
    path = resolve_path(root, relative)
    if not path.is_file() or path.suffix.lower() not in EXTENSIONS:
        raise ValueError('invalid_image')
    if path.stat().st_size > 120 * 1024 * 1024:
        raise ValueError('image_too_large')
    try:
        from PIL import Image, ImageOps
    except ImportError as exc:
        raise ValueError('pillow_unavailable') from exc
    try:
        image = Image.open(path)
    except Image.DecompressionBombError as exc:
        raise ValueError('image_too_large') from exc
    with PREVIEWS, image:
        if image.width * image.height > 55_000_000:
            raise ValueError('image_too_large')
        side = 3000 if large else 400
        if image.format == 'JPEG':
            image.draft('RGB', (side, side))
        image = ImageOps.exif_transpose(image)
        image.thumbnail((side, side))
        if image.mode != 'RGB':
            image = image.convert('RGB')
        out = io.BytesIO()
        image.save(out, 'JPEG', quality=88 if large else 77)
        return out.getvalue()


def handle(handler, mount):
    url = urlsplit(handler.path)
    params = parse_qs(url.query, keep_blank_values=True)
    relative = params.get('path', [''])[0]
    try:
        root = root_dir(mount)
        if url.path == '/photos/list':
            offset = int(params.get('offset', ['0'])[0])
            if not 0 <= offset <= 1000000:
                raise ValueError('invalid_offset')
            handler.send_json(200, list_folder(root, relative, offset))
        else:
            data = preview(root, relative, url.path == '/photos/image')
            handler.send_bytes(200, data, 'image/jpeg')
    except (ValueError, OSError, SyntaxError) as exc:
        key = str(exc) if isinstance(exc, ValueError) and str(exc) in {'photos_not_configured','disk_unavailable','invalid_photo_root','invalid_path','invalid_offset','invalid_image','image_too_large','pillow_unavailable'} else 'photo_unavailable'
        handler.send_json(503 if key in {'photos_not_configured','disk_unavailable','invalid_photo_root','pillow_unavailable'} else 404, {'error': key})
