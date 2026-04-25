const http = require('http');
const url = require('url');
const querystring = require('querystring');

const PORT = process.env.PORT || 3000;
const MAX_BODY_SIZE = 1024 * 1024;

function sanitize(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function createHtml(title, content) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
</head>
<body>
  ${content}
</body>
</html>`;
}

function sendHtml(res, statusCode, html) {
  const body = Buffer.from(html, 'utf8');

  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff',
  });

  res.end(body);
}

function handleGet(req, res, pathname) {
  if (pathname === '/') {
    const html = createHtml(
      'Home',
      '<h1>Home</h1><p>Welcome to the Home Page</p>'
    );

    return sendHtml(res, 200, html);
  }

  if (pathname === '/about') {
    const html = createHtml(
      'About',
      '<h1>About</h1><p>Learn more about us</p>'
    );

    return sendHtml(res, 200, html);
  }

  if (pathname === '/contact') {
    const html = createHtml(
      'Contact',
      '<h1>Contact</h1><p>Get in touch</p>'
    );

    return sendHtml(res, 200, html);
  }

  const html = createHtml(
    '404 Not Found',
    '<h1>Page Not Found</h1><p>The requested page does not exist.</p>'
  );

  return sendHtml(res, 404, html);
}

function handlePost(req, res, pathname) {
  if (pathname !== '/submit') {
    const html = createHtml(
      '404 Not Found',
      '<h1>Page Not Found</h1><p>The requested page does not exist.</p>'
    );

    return sendHtml(res, 404, html);
  }

  let body = '';

  req.on('data', (chunk) => {
    body += chunk;

    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_SIZE) {
      const html = createHtml(
        '413 Payload Too Large',
        '<h1>Payload Too Large</h1><p>Request body is too large.</p>'
      );

      sendHtml(res, 413, html);
      req.destroy();
    }
  });

  req.on('end', () => {
    try {
      const data = querystring.parse(body);

      const name = data.name ? String(data.name).trim() : '';
      const email = data.email ? String(data.email).trim() : '';

      if (!name || !email) {
        const html = createHtml(
          '400 Bad Request',
          '<h1>Invalid form data</h1><p>Name and email are required.</p>'
        );

        return sendHtml(res, 400, html);
      }

      const safeName = sanitize(name);
      const safeEmail = sanitize(email);

      const html = createHtml(
        'Form Submitted',
        `<h1>Form Submitted</h1>
<p>Name: ${safeName}</p>
<p>Email: ${safeEmail}</p>`
      );

      return sendHtml(res, 200, html);
    } catch (error) {
      const html = createHtml(
        '500 Internal Server Error',
        '<h1>Server Error</h1><p>Unexpected server error.</p>'
      );

      return sendHtml(res, 500, html);
    }
  });

  req.on('error', () => {
    const html = createHtml(
      '500 Internal Server Error',
      '<h1>Server Error</h1><p>Unexpected server error.</p>'
    );

    return sendHtml(res, 500, html);
  });
}

const server = http.createServer((req, res) => {
  try {
    const parsedUrl = url.parse(req.url);
    const pathname = parsedUrl.pathname;

    if (req.method === 'GET') {
      return handleGet(req, res, pathname);
    }

    if (req.method === 'POST') {
      return handlePost(req, res, pathname);
    }

    const html = createHtml(
      '404 Not Found',
      '<h1>Page Not Found</h1><p>Unsupported method or route.</p>'
    );

    return sendHtml(res, 404, html);
  } catch (error) {
    const html = createHtml(
      '500 Internal Server Error',
      '<h1>Server Error</h1><p>Unexpected server error.</p>'
    );

    return sendHtml(res, 500, html);
  }
});

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});