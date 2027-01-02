# The code checker

A family enters one short code, such as `FF-7K2M-9QXR-4TB8`. The app sends that code and a random hub number to this checker, once. The checker answers with a signed receipt, and the hub then stays open without internet. Nothing about the family is sent.

- One code opens 3 hubs. The same hub entering its code again uses nothing.
- The signing key is made inside the checker and stays in its database. The app only holds the public half.
- Codes, their labels and the hub numbers are private. Keep them in Cloudflare, not in this repository.

## Set it up in Cloudflare

Menu names change from time to time, so look for the closest match. This makes a new, separate Worker. Do not open or change the one that serves fridgefort.com.

1. Open https://dash.cloudflare.com and go to **D1 SQL database**. Choose **Create Database**, name it `fridgefort-codes`, and choose **Create**.
2. Go to **Workers & Pages** and choose **Create application**. Choose **Start with Hello World!**, then **Get started**.
3. Name it `fridgefort-codes` and choose **Deploy**.
4. On the Worker's page, open the **Bindings** tab and choose **Add binding**. Choose **D1 database**, then **Add binding**. Type `DB` as the variable name, choose the `fridgefort-codes` database, and choose **Add binding**.
5. Open the Worker's **Settings**. Under **Variables and Secrets**, choose **Add**. Choose the type **Secret**, type `ADMIN` as the variable name, and enter a new password of at least 12 letters, numbers or dashes. Choose **Deploy**. Save the password in your password manager.
6. Choose **Edit code** (the `</>` icon). Delete what is there, paste everything from `worker.js`, and deploy it. If you only see **Save**, open **Deployments** afterwards and choose **Deploy version**.
7. Open the Worker's address with `/admin` at the end. Enter the password. The page shows **Make free codes**, the list of codes, and the public key.

Packing the app needs the Worker's address and the public key. Neither is a secret:

```
node tools/sold.mjs ../key-steps-piano ../sold https://<worker address> <public key> '$39' https://<payment page>
```

For the first release, where families only try the payment step, add `--practice` after `sold.mjs` and leave out the payment page.

## Good to know

- **Practice codes** are made by the app's pretend checkout, at most 500 a day. They show as "practice" at the end of the list and never open a hub for good.

- **Do not delete the database.** It holds the signing key. Hubs that are already open stay open, but a new key would need a new copy of the app. If that happens, pack with both keys, new one first: `<new key>,<old key>`.
- **Selling codes:** no payment service is connected. Until one is, make codes on the `/admin` page and send them yourself.
- **Tests:** `node test/paid.mjs` runs the checker on this computer with a stand-in database.
