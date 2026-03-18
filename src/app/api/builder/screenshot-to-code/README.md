# Screenshot-to-Code API Endpoint

**Route:** `POST /api/builder/screenshot-to-code`

Accepts a screenshot/image and generates pixel-perfect, production-ready HTML/CSS using Claude's vision capability. Returns structured `boltArtifact` output compatible with the Control Center builder.

## Input Formats

The endpoint accepts both **multipart/form-data** (for file uploads) and **application/json** (for URLs and base64).

### Multipart Form Data

| Field         | Type     | Required | Description                                                      |
|---------------|----------|----------|------------------------------------------------------------------|
| `image`       | File     | *        | Screenshot file (PNG, JPEG, GIF, or WebP). Max 20MB.             |
| `imageUrl`    | string   | *        | URL to a screenshot image (alternative to file upload).           |
| `description` | string   | No       | Optional context about what the page is (e.g., "SaaS pricing").  |
| `format`      | string   | No       | CSS framework: `tailwind` (default), `bootstrap`, or `vanilla`.  |
| `responsive`  | string   | No       | Set to `false` or `0` to disable responsive output. Default: true. |

*Either `image` or `imageUrl` is required (not both).

### JSON Body

```json
{
  "imageUrl": "https://example.com/screenshot.png",
  "description": "A SaaS pricing page with 3 tiers",
  "format": "tailwind",
  "responsive": true
}
```

Alternative with inline base64:

```json
{
  "imageBase64": "iVBORw0KGgo...",
  "mediaType": "image/png",
  "format": "bootstrap"
}
```

Data URIs are also supported in the `imageUrl` field:

```json
{
  "imageUrl": "data:image/png;base64,iVBORw0KGgo..."
}
```

## Response

```json
{
  "artifacts": [
    {
      "id": "screenshot-to-code",
      "title": "Screenshot Recreation",
      "files": [
        {
          "filePath": "index.html",
          "content": "<!DOCTYPE html>..."
        }
      ],
      "prose": ""
    }
  ],
  "rawResponse": "<boltArtifact ...>...</boltArtifact>",
  "usage": {
    "promptTokens": 1500,
    "completionTokens": 4200
  }
}
```

The `artifacts` array uses the same `ParsedArtifact` format as the `/api/builder/generate` endpoint, so the builder UI can consume it identically.

## Error Responses

| Status | Condition                                              |
|--------|--------------------------------------------------------|
| 400    | Missing image, unsupported type, oversized file, bad content type |
| 500    | Anthropic API error, network failure, internal error   |

```json
{
  "error": "Unsupported image type: image/bmp. Supported: image/png, image/jpeg, image/gif, image/webp"
}
```

## Examples

### cURL with file upload

```bash
curl -X POST http://localhost:3001/api/builder/screenshot-to-code \
  -F "image=@screenshot.png" \
  -F "format=tailwind" \
  -F "description=E-commerce product page"
```

### cURL with image URL

```bash
curl -X POST http://localhost:3001/api/builder/screenshot-to-code \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/screenshot.png",
    "format": "bootstrap",
    "responsive": true
  }'
```

### JavaScript (fetch with file upload)

```javascript
const formData = new FormData();
formData.append('image', fileInput.files[0]);
formData.append('format', 'tailwind');
formData.append('description', 'Landing page hero section');

const res = await fetch('/api/builder/screenshot-to-code', {
  method: 'POST',
  body: formData,
});

const { artifacts, rawResponse, usage } = await res.json();
// artifacts[0].files contains the generated HTML/CSS files
```

### JavaScript (fetch with base64)

```javascript
const res = await fetch('/api/builder/screenshot-to-code', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    imageBase64: base64String,
    mediaType: 'image/png',
    format: 'vanilla',
  }),
});
```

## Configuration

| Env Variable       | Required | Description                     |
|--------------------|----------|---------------------------------|
| `ANTHROPIC_API_KEY`| Yes      | Anthropic API key for Claude vision |

The endpoint uses Claude Sonnet 4 (`claude-sonnet-4-20250514`) with a 16,000 token max output. The route timeout is set to 120 seconds via `maxDuration`.

## Supported Image Types

- PNG (`image/png`)
- JPEG (`image/jpeg`)
- GIF (`image/gif`)
- WebP (`image/webp`)

Maximum file size: 20MB.
