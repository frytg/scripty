# frytg / matrix-webhook

Single-file webhook that forwards HTTP requests to a Matrix room using [matrix-js-sdk](https://github.com/matrix-org/matrix-js-sdk), [Hono](https://hono.dev), and TypeScript on [Deno](https://deno.com) or [Bun](https://bun.sh).

## Setup

Create a Matrix access token for a bot or user account that is joined to the target room. Set:

| Variable | Description |
| --- | --- |
| `MATRIX_HOMESERVER` | Homeserver base URL, e.g. `https://matrix.org` |
| `MATRIX_ACCESS_TOKEN` | Access token for the sending account |
| `MATRIX_USER_ID` | Full MXID, e.g. `@bot:matrix.org` |
| `MATRIX_ROOM_ID` | Default room ID, e.g. `!abc:matrix.org` |
| `WEBHOOK_SECRET` | Optional bearer token required on `POST /webhook` |
| `PORT` | Optional listen port (default `8002`) |

## Usage

### Deno

```bash
export MATRIX_HOMESERVER=https://matrix.org
export MATRIX_ACCESS_TOKEN=syt_...
export MATRIX_USER_ID=@bot:matrix.org
export MATRIX_ROOM_ID='!roomid:matrix.org'
export WEBHOOK_SECRET=change-me

deno serve --port 8002 --allow-net --allow-env matrix-webhook/matrix-webhook.ts
```

### Bun

```bash
export MATRIX_HOMESERVER=https://matrix.org
export MATRIX_ACCESS_TOKEN=syt_...
export MATRIX_USER_ID=@bot:matrix.org
export MATRIX_ROOM_ID='!roomid:matrix.org'
export WEBHOOK_SECRET=change-me

bun run matrix-webhook/matrix-webhook.ts
```

### Send a message

```bash
curl -X POST http://localhost:8002/webhook \
  -H 'authorization: Bearer change-me' \
  -H 'content-type: application/json' \
  -d '{"text":"Hello from the webhook"}'
```

The JSON body accepts `text`, `message`, or `body`. You can override the default room with `room_id`.

```json
{
  "ok": true,
  "event_id": "$...",
  "room_id": "!roomid:matrix.org"
}
```

## Deployment

The script exports a Hono app as the default export, so it can also be mounted by other runtimes. It includes a Bunny EdgeScript adapter like the other scripts in this repo.
