# Ops Investigation Agent

A self-hosted web app that lets you drive the Claude Code or Codex CLI on your own machine from a
browser, mainly from a phone. You register folders as projects, pick one, and ask questions in a
chat. Each chat is one CLI session running in that folder, so it can read the code and, if you
allow it, check logs and databases over SSH.

It runs directly on the host (no Docker) because it uses what is already there: the logged-in
CLI, your SSH keys and your real folder paths.

## Requirements

- Python 3.12
- Node.js 20.19+ or 22.12+ (only to build the web client)
- `claude` and/or `codex` installed and logged in on the same machine
- [pm2](https://pm2.keymetrics.io/) to keep it running (optional)

## Install

```bash
git clone https://github.com/jngsu/ops-investigation-agent.git
cd ops-investigation-agent

cd client && npm install && npm run build
cd ../server && python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

## Run

```bash
# from server/
pm2 start ecosystem.config.js    # listens on 127.0.0.1:8080
pm2 save
```

Without pm2: `.venv/bin/python -m app.main --port 8080`

The server listens on localhost only. Reaching it from your phone (reverse proxy, tunnel, VPN) is
up to you. If a proxy sits in front, turn off response buffering so replies stream.

## First login

The first visit asks you to choose a password, together with a one-time setup code that the
server prints to its log:

```bash
pm2 logs ops --lines 20
```

Forgot the password? Run `.venv/bin/python -m app.main --reset-password` in `server/` and open
the app again to get a new setup code.

## Images

You can attach up to four images to a message, from the phone's gallery or by pasting. They are
shrunk in the browser and stored under `server/data/images/`, and are removed with the chat.

If a reverse proxy sits in front of the app, raise its upload limit. nginx accepts only 1 MB by
default: add `client_max_body_size 20m;` to the server block.

## Update

```bash
git pull
cd client && npm install && npm run build
cd ../server && .venv/bin/pip install -r requirements.txt && pm2 restart ops
```

## Security

Read this before exposing the app.

- Each chat is either **read-only** or **full access**, chosen when the chat is created.
- A read-only chat runs the CLI in its default mode, where anything needing approval (file
  writes, shell commands, network) is refused. This relies on the CLI's behavior. It is not a
  sandbox provided by this app.
- A full-access chat skips every approval. The AI can run any command as the user running the
  server, including SSH and database clients.
- Full access is available by default, so **the login password is effectively shell access to
  this machine**. Use a strong, unique password and put the app behind something you trust.
- To allow read-only chats only, start with `pm2 start ecosystem.config.js --env locked`
  (or `--no-full-access`).

## Options

| Option | Environment variable | Meaning |
| --- | --- | --- |
| `--port` | `PORT` | Port to listen on (8000, or 8080 with the pm2 file) |
| `--no-full-access` | `OPS_ALLOW_FULL_ACCESS=0` | Allow read-only chats only |
| `--reset-password` | | Remove the password and exit |
| `--reload` | | Restart on code changes (development) |
| | `OPS_DB_PATH` | SQLite file (default `server/data/ops.sqlite3`) |
| | `OPS_BROWSE_ROOT` | Top folder of the folder picker (default: home folder) |

## Development

```bash
cd server && .venv/bin/python -m app.main --reload   # API on :8000
cd client && npm run dev                              # UI with /api proxied to :8000
```
