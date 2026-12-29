# Discord sign-in setup

Questborne uses Firebase Authentication as its identity system. Discord is added as a custom OpenID Connect provider; the browser only receives the Firebase user session. Discord's client secret stays in Firebase's provider configuration and is never placed in Vite environment variables or shipped to the client.

## Important prerequisite

Firebase's custom OpenID Connect providers require the project to be upgraded to Firebase Authentication with Identity Platform. Confirm that the Questborne Firebase project has Identity Platform enabled before configuring this provider. This may change billing; review the current Firebase pricing and enablement terms before upgrading.

## 1. Create a Discord application

1. Open the Discord Developer Portal: https://discord.com/developers/applications
2. Create an application named Questborne (or select the existing Questborne application).
3. Open OAuth2 settings and copy its Client ID and Client Secret.
4. Keep the Client Secret private. Do not add it to GitHub, Vite variables, or client-side code.

## 2. Configure Firebase Authentication

1. Open Firebase project questborne-fff9a.
2. Go to Authentication, then Sign-in method, then Add new provider, then OpenID Connect.
3. Select the authorization code flow.
4. Set the provider name to discord. Confirm the resulting provider ID is exactly oidc.discord.
5. Set the issuer to https://discord.com.
6. Enter the Discord Client ID and Client Secret.
7. Save and enable the provider.

The code requests the minimal profile scopes openid, identify, and email. Questborne does not request guild, message, friend, or server permissions.

## 3. Register the Firebase callback in Discord

Copy the OAuth redirect URI shown by the Firebase OIDC provider configuration. It normally has this form:

```
https://questborne-fff9a.firebaseapp.com/__/auth/handler
```

Add the exact URI to the Discord application's OAuth2 Redirects list. If Firebase displays a different callback URL for this project, use the exact displayed value.

## 4. Authorized domains

In Firebase Authentication settings, add every Questborne domain used for sign-in, including the production domain and any preview/custom domains you intend to test.

## 5. Test

1. Deploy the branch containing the Discord button.
2. Open Questborne in a browser using an authorized domain.
3. Test Discord sign-in for a new account and for a returning account.
4. Confirm the Firebase user has provider ID oidc.discord and that Questborne creates/loads the player's cloud profile.
5. Test cancellation, popup blocking, and an unconfigured provider. Do not merge until the flow is verified.

## Account-linking note

A Discord login may produce a separate Firebase account from an existing Google or email account, even if the email address looks the same. Do not automatically merge accounts based only on matching email. Add an explicit, authenticated account-linking flow later so users can safely connect Discord to an existing Questborne identity.
