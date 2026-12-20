Hosting a SpyneJS Application

SpyneJS applications are single-page applications (SPAs) and can be deployed on any modern hosting platform that supports basic rewrite rules.

No framework-specific server, middleware, or runtime is required.

⸻

Two Builds

npm run build writes the application into dist/: one index.html, which draws every page in the browser.

npm run build:static writes the same application, and beside it one HTML file for each page, holding that page's own title, description and text. A search engine, a link preview or an agent that does not run JavaScript then reads each page as its own. A visitor's browser still runs the application as before.

Deploy the output of build:static for any site that should be found by search or shared as links. It is the same dist/ folder with more files in it.

⸻

Required Routing Behavior

Correct routing configuration is the only requirement for hosting a SpyneJS application. There are three rules, applied in this order.

1. Static Assets

Requests for static resources must return the actual file and must not be rewritten.

Static assets are served from:

/assets/*

Examples:
•	/assets/main.js
•	/assets/styles.css
•	/assets/images/logo.png

The files the static build writes at the root are served the same way: /sitemap.xml, /robots.txt, /llms.txt, /llms-full.txt, and each page's Markdown, such as /about.md.

2. A Page's Own File

When the static build has written a file for the requested page, return that file.

The file for a page is index.html inside a folder named for the page's address:
•	/ returns /index.html
•	/about returns /about/index.html
•	/products/123 returns /products/123/index.html

The address has no closing slash. /about is the page's address, and the one written in its canonical tag and in the sitemap. If the platform adds a slash (/about/), have it answer with the same file and leave the address in the page as it is.

3. Every Other Application Route

All other requests to application paths must return:

/index.html

This allows the SpyneJS runtime to manage routing and application state internally, and to show its own not-found page for an address that is no page.

Where the platform lets the status be set, an address that has no file of its own should answer with status 404 while still returning /index.html, so that a search engine does not record a page that does not exist.

Without the static build, rule 2 never applies, and every application route returns /index.html.

⸻

Universal Deployment Prompt

Use the following prompt when configuring hosting, working with DevOps teams, or using AI-assisted deployment tools:

This application is a single-page application with a static file for each page.

Requests to /assets/* and to any path with a file extension must return the corresponding file directly and must not be rewritten.

A request for an application route such as /about must return the file /about/index.html when that file exists.

Every other application route must return /index.html, with status 404 where the platform can set it.

Addresses have no closing slash. Do not redirect /about to /about/.

No server-side code or additional routing logic is required.

This configuration works for all established hosting platforms, including static hosts, CDNs, and traditional web servers.

⸻

Before Deploying the Static Build

•	Set the site's public address in src/static/data/app.model.json, as site.url (https://example.com). The build stops without it, because the canonical addresses and the sitemap are written from it.
•	Set the picture a shared link shows, as site.image: an address, or a path under the site. It starts as the template's placeholder, a plain picture; replace it with the site's own.
•	Run npm run build:static and deploy dist/.
•	Run it again whenever the content changes. The pages' files are written at build time and do not follow a later edit on their own.

The build prints a report and saves it as static-report.json at the project's root, outside dist/: for each page, what was written and what could not be. A page that depends on what only a browser has is reported as incomplete; npm run build:static:full draws those pages in a browser already on the machine. It is optional, and installs nothing by itself.

⸻

Host Recipes

A recipe is listed here once an application made by spyne-cli has been deployed with it and its pages fetched without JavaScript. Each one applies the three rules above on one host.

AWS: S3 with CloudFront

Verified 2026-12-20 with an application made by spyne-cli 0.12.1 (Material Design 3), on a distribution's own cloudfront.net address. A custom domain and its certificate were not part of the test.

What was fetched without JavaScript: / and /about returned their own files with status 200, and /about/ returned the same file as /about. /about.md, /sitemap.xml, /llms.txt and /robots.txt returned as files. /nope returned /index.html with status 404.

The parts:
•	A private S3 bucket, with Block Public Access on. The distribution reads it through an origin access control; nothing reads it directly.
•	A CloudFront function on viewer request, which asks the bucket for a page's own file.
•	A CloudFront distribution, with one custom error response for an address that has no file.

1. Create the bucket.

```bash
aws s3api create-bucket --bucket <bucket> --region us-east-1
```

A new bucket has Block Public Access on. Leave it on. In a region other than us-east-1, add --create-bucket-configuration LocationConstraint=<region>.

2. Create and publish the function. Save this as pages.js:

```javascript
// Viewer request, runtime cloudfront-js-2.0.
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // The root is the distribution's default root object.
  if (uri === '/') return request;

  // A file, by its extension: /assets/main.js, /sitemap.xml, /about.md.
  if (/\.\w+$/.test(uri)) return request;

  // A page: /about and /about/ both ask for /about/index.html.
  request.uri = uri.replace(/\/+$/, '') + '/index.html';
  return request;
}
```

```bash
aws cloudfront create-function --name <name> --function-config "Comment=page files,Runtime=cloudfront-js-2.0" --function-code fileb://pages.js
aws cloudfront publish-function --name <name> --if-match <the ETag the first command printed>
```

3. Create an origin access control for the bucket.

```bash
aws cloudfront create-origin-access-control --origin-access-control-config Name=<bucket>,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3
```

4. Create the distribution, with these settings:
•	Origin: <bucket>.s3.<region>.amazonaws.com, the bucket's REST address and not its website address, with the origin access control from step 3.
•	Default root object: index.html.
•	Default behavior: redirect HTTP to HTTPS, the function from step 2 on viewer request.
•	Custom error response: error code 403, response page /index.html, response code 404.

The bucket answers 403 for a file that is not there, because the distribution may read objects and may not list them. The error response turns that into /index.html with status 404, which is rule 3.

5. Let the distribution read the bucket. Put this bucket policy, with the distribution's ARN:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Service": "cloudfront.amazonaws.com"},
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::<bucket>/*",
    "Condition": {"StringEquals": {"AWS:SourceArn": "<distribution ARN>"}}
  }]
}
```

6. Deploy. Set site.url to the site's public address, then:

```bash
npm run build:static
aws s3 sync dist/ s3://<bucket>/ --delete --cache-control no-cache
aws cloudfront create-invalidation --distribution-id <distribution id> --paths "/*"
```

Run step 6 again whenever the content changes.

⸻

Embedding SpyneJS in Other Applications

SpyneJS can be embedded inside existing systems such as CMSs, portals, or enterprise shell applications.

When embedding:
•	Prefer query-based routing over path-based routing
•	Use URL parameters to drive application state and navigation
•	Avoid intercepting or rewriting host application routes

SpyneJS provides a query route type specifically for this purpose.

This approach allows SpyneJS to operate as a contained application engine without interfering with the host application’s routing model.

⸻

Summary
•	Works on any modern hosting platform
•	Requires only basic rewrite rules
•	Every page can be read without JavaScript, from its own file
•	Clean separation between application routes and static assets
•	Safe to embed inside existing applications

SpyneJS is intentionally deployment-agnostic.
