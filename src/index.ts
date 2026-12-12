export interface Env {
	GITHUB_CLIENT_ID: string;
	GITHUB_CLIENT_SECRET: string;
}

const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === "/" || url.pathname === "") {
			return new Response("Decap CMS OAuth proxy is running.", { status: 200 });
		}

		if (url.pathname.endsWith("/auth")) {
			return handleAuth(url, env);
		}

		if (url.pathname.endsWith("/callback")) {
			return handleCallback(url, env);
		}

		return new Response("Not found", { status: 404 });
	},
};

// Step 1: redirect dell'utente verso GitHub per autorizzare l'app
function handleAuth(url: URL, env: Env): Response {
	const redirectUri = `${url.origin}/api/callback`;

	const authorizeUrl = new URL(GITHUB_AUTHORIZE_URL);
	authorizeUrl.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
	authorizeUrl.searchParams.set("redirect_uri", redirectUri);
	authorizeUrl.searchParams.set("scope", "repo,user");

	return Response.redirect(authorizeUrl.toString(), 302);
}

// Step 2: GitHub torna qui con un "code" da scambiare per un access token,
// poi comunichiamo il token alla finestra di Decap CMS via postMessage
async function handleCallback(url: URL, env: Env): Promise<Response> {
	const code = url.searchParams.get("code");

	if (!code) {
		return new Response("Missing code parameter", { status: 400 });
	}

	const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json",
		},
		body: JSON.stringify({
			client_id: env.GITHUB_CLIENT_ID,
			client_secret: env.GITHUB_CLIENT_SECRET,
			code,
		}),
	});

	const tokenData: { access_token?: string; error?: string } = await tokenResponse.json();

	if (!tokenData.access_token) {
		return new Response(
			`Errore nello scambio del token: ${tokenData.error ?? "sconosciuto"}`,
			{ status: 400 }
		);
	}

	const token = tokenData.access_token;

	// Questo script viene eseguito nella finestra popup aperta da Decap CMS:
	// invia il token alla finestra principale e poi si chiude
	const script = `
		<script>
			(function() {
				function receiveMessage(e) {
					window.opener.postMessage(
						'authorization:github:success:${JSON.stringify({ token })}',
						e.origin
					);
					window.removeEventListener("message", receiveMessage, false);
				}
				window.addEventListener("message", receiveMessage, false);
				window.opener.postMessage("authorizing:github", "*");
			})();
		</script>
	`;

	return new Response(script, {
		status: 200,
		headers: { "Content-Type": "text/html" },
	});
}