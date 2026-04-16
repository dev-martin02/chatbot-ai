import { google } from "googleapis";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";

dotenv.config();

const YOUR_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const YOUR_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const YOUR_REDIRECT_URL = "http://localhost:3000/"; // Where the user will be redirected after granting permissions

const oauth2Client = new google.auth.OAuth2(
  YOUR_CLIENT_ID,
  YOUR_CLIENT_SECRET,
  YOUR_REDIRECT_URL,
);

const scopes = ["https://www.googleapis.com/auth/tasks"];
const tokenFilePath = `${import.meta.dir}/token.json`;

const authorizeUrl = oauth2Client.generateAuthUrl({
  // 'online' will only return an access token that will live for a short time, 'offline' will return a refresh token that can live "longer" and be used to get new access tokens
  access_type: "offline",
  scope: scopes,
});

let isTokenValid = false;

// read the token file if it exists and set the credentials
try {
  const tokenData = await readFile(tokenFilePath, "utf8");

  if (tokenData) {
    const { token } = JSON.parse(tokenData);
    oauth2Client.setCredentials({ refresh_token: token.refresh_token });
    isTokenValid = true;
  }
} catch (err) {
  console.log("No token found, starting authorization flow.");
}

function authorize() {
  const server = Bun.serve({
    port: 3000,
    async fetch(request) {
      const url = new URL(request.url); // ?????
      const code = url.searchParams.get("code");
      if (code) {
        const { tokens } = await oauth2Client.getToken(code);
        await Bun.write(
          tokenFilePath,
          JSON.stringify({ token: tokens }, null, 2),
        );
        oauth2Client.setCredentials(tokens);

        return new Response(
          "Authorization code received. You can close this window and re-run the program.",
        );
      }
      return Response.redirect(authorizeUrl, 302);
    },
  });
}

export async function getGoogleTasksObj() {
  if (isTokenValid) {
    const googleTasks = await google.tasks({
      version: "v1",
      auth: oauth2Client,
    });
    return googleTasks;
  } else {
    console.log("Please visit the following URL to authorize the application:");
    console.log(authorizeUrl);
  }
}
