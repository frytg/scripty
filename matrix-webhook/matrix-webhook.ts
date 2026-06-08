import { createClient } from 'npm:matrix-js-sdk@37'
import { Hono } from 'npm:hono@4'

const env = (key: string): string | undefined =>
	typeof Deno !== 'undefined' ? Deno.env.get(key) : process.env[key]

const required = (key: string): string => {
	const value = env(key)
	if (!value) throw new Error(`Missing required environment variable: ${key}`)
	return value
}

const matrixClient = createClient({
	baseUrl: required('MATRIX_HOMESERVER'),
	accessToken: required('MATRIX_ACCESS_TOKEN'),
	userId: required('MATRIX_USER_ID'),
})

const defaultRoomId = required('MATRIX_ROOM_ID')
const webhookSecret = env('WEBHOOK_SECRET')

type WebhookBody = {
	text?: string
	message?: string
	body?: string
	room_id?: string
	roomId?: string
}

const extractText = (body: WebhookBody): string | undefined =>
	body.text ?? body.message ?? body.body

const authorize = (authorization: string | undefined): boolean => {
	if (!webhookSecret) return true
	if (!authorization?.startsWith('Bearer ')) return false
	return authorization.slice('Bearer '.length) === webhookSecret
}

const app = new Hono()

app.get('/', (c) =>
	c.json({
		ok: true,
		webhook: 'POST /webhook',
		room_id: defaultRoomId,
	}),
)

app.post('/webhook', async (c) => {
	if (!authorize(c.req.header('authorization'))) {
		return c.json({ ok: false, error: 'Unauthorized' }, 401)
	}

	let payload: WebhookBody
	try {
		payload = await c.req.json<WebhookBody>()
	} catch {
		return c.json({ ok: false, error: 'Expected JSON body' }, 400)
	}

	const text = extractText(payload)?.trim()
	if (!text) {
		return c.json(
			{ ok: false, error: 'Missing message text (use text, message, or body)' },
			400,
		)
	}

	const roomId = payload.room_id ?? payload.roomId ?? defaultRoomId

	try {
		const { event_id } = await matrixClient.sendTextMessage(roomId, text)
		return c.json({ ok: true, event_id, room_id: roomId })
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to send message'
		return c.json({ ok: false, error: message }, 502)
	}
})

// @ts-expect-error: Bunny is available in the EdgeScript environment
// biome-ignore lint/correctness/noUndeclaredVariables: Bunny is available in the EdgeScript environment
if (typeof Bunny !== 'undefined') Bunny.v1.serve((req: Request): Response | Promise<Response> => app.fetch(req))

const port = Number(env('PORT') ?? 8002)

// @ts-expect-error: Bun global is available in the Bun runtime
if (typeof Bun !== 'undefined' && import.meta.main) {
	// @ts-expect-error: Bun global is available in the Bun runtime
	Bun.serve({ port, fetch: app.fetch })
}

export default app
