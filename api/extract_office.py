import base64
import binascii
import io
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler

MAX_BODY = int(4.25 * 1024 * 1024)
MAX_FILE = 3 * 1024 * 1024
MAX_EXPANDED = 24 * 1024 * 1024
MAX_ENTRIES = 5000
MAX_TEXT = 100_000

WORD_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
DRAWING_NS = "{http://schemas.openxmlformats.org/drawingml/2006/main}"


def respond(handler, status, payload):
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(raw)))
    handler.end_headers()
    handler.wfile.write(raw)


def paragraph_text(element):
    return "".join(node.text or "" for node in element.iter(WORD_NS + "t")).strip()


def extract_docx(archive):
    root = ET.fromstring(archive.read("word/document.xml"))
    body = root.find(WORD_NS + "body")
    if body is None:
        return ""

    chunks = []
    for child in body:
        if child.tag == WORD_NS + "p":
            value = paragraph_text(child)
            if value:
                chunks.append(value)
        elif child.tag == WORD_NS + "tbl":
            for row in child.findall(WORD_NS + "tr"):
                cells = []
                for cell in row.findall(WORD_NS + "tc"):
                    value = " ".join(
                        text for text in (paragraph_text(p) for p in cell.findall(WORD_NS + "p")) if text
                    )
                    cells.append(value.replace("\\n", " ").strip())
                if any(cells):
                    chunks.append(" | ".join(cells))
    return "\\n".join(chunks)


def extract_pptx(archive):
    slide_names = []
    for name in archive.namelist():
        match = re.fullmatch(r"ppt/slides/slide(\\d+)\\.xml", name)
        if match:
            slide_names.append((int(match.group(1)), name))

    chunks = []
    for number, name in sorted(slide_names):
        root = ET.fromstring(archive.read(name))
        parts = []
        # DrawingML text nodes cover text boxes, titles, and table cells.
        for node in root.iter(DRAWING_NS + "t"):
            value = (node.text or "").strip()
            if value:
                parts.append(value)
        if parts:
            chunks.append(f"[Slide {number}]\\n" + "\\n".join(parts))
    return "\\n\\n".join(chunks)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return respond(self, 400, {"error": "Invalid request size."})

        if length <= 0 or length > MAX_BODY:
            return respond(self, 413, {"error": "Upload is too large. Please keep Word and PowerPoint files under 3 MB."})

        try:
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                return respond(self, 400, {"error": "Invalid upload request."})

            filename = str(payload.get("filename", ""))[:180]
            encoded = payload.get("data", "")
            if not isinstance(encoded, str) or not filename:
                return respond(self, 400, {"error": "Choose a Word or PowerPoint file first."})

            extension = filename.lower().rsplit(".", 1)[-1]
            if extension not in ("docx", "pptx"):
                return respond(self, 415, {"error": "Only .docx and .pptx files are supported here."})

            try:
                raw = base64.b64decode(encoded, validate=True)
            except (binascii.Error, ValueError):
                return respond(self, 400, {"error": "The uploaded file data is invalid. Please select the file again."})

            if not raw or len(raw) > MAX_FILE:
                return respond(self, 413, {"error": "Keep Word and PowerPoint files under 3 MB."})

            with zipfile.ZipFile(io.BytesIO(raw)) as archive:
                entries = archive.infolist()
                if len(entries) > MAX_ENTRIES:
                    return respond(self, 413, {"error": "This document contains too many internal files to process safely."})
                if sum(item.file_size for item in entries) > MAX_EXPANDED:
                    return respond(self, 413, {"error": "This document expands beyond the safe processing limit."})
                required = "word/document.xml" if extension == "docx" else "ppt/presentation.xml"
                if required not in archive.namelist():
                    return respond(self, 400, {"error": "That file does not look like a valid Office document."})

                extracted = extract_docx(archive) if extension == "docx" else extract_pptx(archive)

            extracted = extracted.strip()
            if len(extracted) < 50:
                return respond(self, 422, {"error": "No readable text was found. Scanned pages and images need OCR; paste the text instead."})

            return respond(self, 200, {
                "text": extracted[:MAX_TEXT],
                "truncated": len(extracted) > MAX_TEXT,
                "characters": len(extracted),
            })
        except (zipfile.BadZipFile, ET.ParseError):
            return respond(self, 400, {"error": "The selected file is damaged or is not a valid Office document."})
        except Exception:
            return respond(self, 422, {"error": "Could not extract this document. Try saving it again as .docx or .pptx."})

    def do_GET(self):
        respond(self, 405, {"error": "Use POST to extract a document."})

    def do_HEAD(self):
        self.send_response(405)
        self.send_header("Allow", "POST")
        self.end_headers()

    def log_message(self, format, *args):
        return
