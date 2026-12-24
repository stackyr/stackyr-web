import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import nodemailer from 'npm:nodemailer@6.9.16';

function getCorsHeaders(req) {
  const allowedRaw = Deno.env.get('ALLOWED_ORIGINS') || '';
  const reqOrigin = req.headers.get('origin') || '';
  let allowOrigin = '*';
  if (allowedRaw.trim()) {
    const list = allowedRaw.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
    if (reqOrigin && list.includes(reqOrigin.replace(/\/$/, ''))) {
      allowOrigin = reqOrigin;
    } else if (list.length > 0) {
      allowOrigin = list[0];
    }
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function generateSecure6DigitOtp() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function isValidEmailFormat(email) {
  return typeof email === 'string' && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim());
}

function escapeHtml(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEmailMoney(amount, currency = 'INR') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '';
  const code = String(currency || 'INR').trim().toUpperCase();
  const map = {
    INR: { symbol: '₹', locale: 'en-IN', decimals: 0 },
    USD: { symbol: '$', locale: 'en-US', decimals: Number.isInteger(num) ? 0 : 2 },
    EUR: { symbol: '€', locale: 'en-IE', decimals: Number.isInteger(num) ? 0 : 2 },
    GBP: { symbol: '£', locale: 'en-GB', decimals: Number.isInteger(num) ? 0 : 2 },
  };
  const cfg = map[code] || { symbol: `${code} `, locale: 'en-US', decimals: 2 };
  return `${cfg.symbol}${num.toLocaleString(cfg.locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  })}`;
}

function wrapEmailLayout({ siteName, heading, preheader, bodyHtml, ctaLabel, ctaUrl }) {
  const safeName = escapeHtml(siteName || 'STACKYR Web');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0a0908;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#fff3e6;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader || heading)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a0908;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%;background-color:#15120f;border-radius:24px;border:1px solid #2b241e;overflow:hidden;border-collapse:separate;">
          <tr>
            <td style="padding:24px 24px;background-color:#1a1410;border-bottom:1px solid #2b241e;">
              <div style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#ff5a00;color:#140800;font-weight:700;font-size:12px;letter-spacing:0.3px;">
                ${safeName}
              </div>
              <h1 style="margin:14px 0 0;font-size:22px;line-height:28px;font-weight:700;color:#fff3e6;">
                ${escapeHtml(heading)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 24px;font-size:14.5px;line-height:23px;color:#cbb8a6;">
              ${bodyHtml}
              ${
                ctaLabel && ctaUrl
                  ? `<div style="margin-top:24px;">
                      <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 24px;border-radius:9999px;background-color:#ff5a00;color:#140800;text-decoration:none;font-weight:700;font-size:14px;">
                        ${escapeHtml(ctaLabel)} &rarr;
                      </a>
                    </div>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background-color:#110e0c;border-top:1px solid #2b241e;font-size:12px;color:#7d7064;">
              Sent automatically by ${safeName}. Need help? Simply reply to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderAnswersSummary(answers) {
  if (!answers || typeof answers !== 'object') return '<p style="color:#a8998a;">No structured answers attached.</p>';
  const entries = Object.entries(answers).filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!entries.length) return '<p style="color:#a8998a;">No structured answers attached.</p>';

  const rows = entries
    .map(([key, val]) => {
      const formattedVal = Array.isArray(val)
        ? val.join(', ')
        : typeof val === 'object'
        ? JSON.stringify(val)
        : String(val);
      const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      return `<tr>
        <td style="padding:9px 12px;border-bottom:1px solid #2b241e;font-weight:600;color:#fff3e6;width:38%;vertical-align:top;word-break:break-word;">${escapeHtml(label)}</td>
        <td style="padding:9px 12px;border-bottom:1px solid #2b241e;color:#a8998a;word-break:break-word;">${escapeHtml(formattedVal)}</td>
      </tr>`;
    })
    .join('');

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a0908;border:1px solid #2b241e;border-radius:14px;overflow:hidden;border-collapse:collapse;margin-top:12px;font-size:13px;">${rows}</table>`;
}

function createTransporter({ host, port, user, pass }) {
  const numericPort = Number(port) || 465;
  return nodemailer.createTransport({
    host: host || 'smtp.gmail.com',
    port: numericPort,
    secure: numericPort === 465,
    auth: {
      user,
      pass: String(pass).replace(/\s+/g, ''),
    },
  });
}

async function sendViaSmtp({ transporter, from, to, subject, html, replyTo, attachments }) {
  const mailOptions = {
    from,
    to: Array.isArray(to) ? to.join(', ') : to,
    subject,
    html,
  };
  if (replyTo) mailOptions.replyTo = replyTo;
  if (Array.isArray(attachments) && attachments.length > 0) {
    mailOptions.attachments = attachments
      .filter((att) => att && att.filename && att.content)
      .map((att) => {
        const raw = String(att.content);
        const cleanBase64 = raw.includes('base64,') ? raw.split('base64,')[1] : raw;
        return {
          filename: String(att.filename),
          content: cleanBase64,
          encoding: 'base64',
          contentType: att.contentType || 'application/octet-stream',
        };
      });
  }

  return await transporter.sendMail(mailOptions);
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await req.json();
    const { type, data = {}, siteUrl = '' } = body || {};

    // Basic attachment base64 cap (~6 MB raw) to prevent memory abuse
    if (data?.quotation_pdf_base64 && String(data.quotation_pdf_base64).length > 8_500_000) {
      return new Response(
        JSON.stringify({ ok: false, error: 'PDF attachment exceeds max allowed size (6 MB).' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (Array.isArray(data?.attachments)) {
      const totalLen = data.attachments.reduce((s, a) => s + String(a?.content || '').length, 0);
      if (totalLen > 8_500_000) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Total attachments exceed max allowed size (6 MB).' }),
          { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const gmailUser = Deno.env.get('GMAIL_USER') || Deno.env.get('SMTP_USER');
    const gmailPass = Deno.env.get('GMAIL_APP_PASSWORD') || Deno.env.get('SMTP_PASS');
    const smtpHost = Deno.env.get('SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = Deno.env.get('SMTP_PORT') || '465';

    // Load live site settings via service role when available
    let settings = {
      site_name: 'STACKYR Web',
      contact_email: gmailUser || 'hello@stackyrweb.com',
      admin_notification_email: gmailUser || 'admin@stackyrweb.com',
    };

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabaseAdmin = supabaseUrl && serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;

    if (supabaseAdmin) {
      const { data: settingsRow } = await supabaseAdmin
        .from('site_settings')
        .select('site_name, contact_email, admin_notification_email')
        .eq('id', 1)
        .maybeSingle();
      if (settingsRow) {
        settings = { ...settings, ...settingsRow };
      }
    }

    // Strict JWT + Admin Role enforcement for admin-only email events (order_updated, contact_reply)
    if ((type === 'order_updated' || type === 'contact_reply') && (supabaseAdmin || supabaseAnonKey)) {
      const authHeader = req.headers.get('authorization') || '';
      const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!jwt) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Authorization required. Please sign in again.' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const authClient = supabaseAdmin || createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: userRes, error: authErr } = await authClient.auth.getUser(jwt);
      const userId = userRes?.user?.id;
      const userEmail = String(userRes?.user?.email || '').trim().toLowerCase();

      if (authErr || !userId) {
        return new Response(
          JSON.stringify({ ok: false, error: `Invalid session token: ${authErr?.message || 'please sign in again.'}` }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check role using BOTH service_role AND caller JWT/RLS (plus is_admin RPC)
      let isAdminVerified = false;
      let debugNotes = [];

      if (supabaseAdmin) {
        const { data: profById, error: errById } = await supabaseAdmin
          .from('user_profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle();
        if (errById) debugNotes.push(`adminIdErr:${errById.message}`);
        if (String(profById?.role || '').trim().toLowerCase() === 'admin') {
          isAdminVerified = true;
        } else if (userEmail) {
          const { data: profByEmail, error: errByEmail } = await supabaseAdmin
            .from('user_profiles')
            .select('role')
            .ilike('email', userEmail)
            .eq('role', 'admin')
            .limit(1);
          if (errByEmail) debugNotes.push(`adminEmailErr:${errByEmail.message}`);
          if (Array.isArray(profByEmail) && profByEmail.length > 0) {
            isAdminVerified = true;
          }
        }
      }

      if (!isAdminVerified && supabaseUrl && (supabaseAnonKey || serviceRoleKey)) {
        const userClient = createClient(supabaseUrl, supabaseAnonKey || serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${jwt}` } },
        });
        const { data: rpcAdmin, error: rpcErr } = await userClient.rpc('is_admin');
        if (rpcErr) debugNotes.push(`rpcErr:${rpcErr.message}`);
        if (rpcAdmin === true) {
          isAdminVerified = true;
        } else {
          const { data: selfProf, error: selfErr } = await userClient
            .from('user_profiles')
            .select('role')
            .eq('id', userId)
            .maybeSingle();
          if (selfErr) debugNotes.push(`selfErr:${selfErr.message}`);
          if (String(selfProf?.role || '').trim().toLowerCase() === 'admin') {
            isAdminVerified = true;
          } else {
            debugNotes.push(`role:${selfProf?.role || 'null'}`);
          }
        }
      }

      if (!isAdminVerified) {
        console.warn('[send-email] Admin check denied:', { userId, userEmail, debugNotes });
        return new Response(
          JSON.stringify({
            ok: false,
            error: `Admin role required (${userEmail || userId}${debugNotes.length ? ' · ' + debugNotes.join(', ') : ''}).`,
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (type === 'ping') {
      return new Response(
        JSON.stringify({ ok: true, smtpConfigured: Boolean(gmailUser && gmailPass) }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!gmailUser || !gmailPass) {
      console.warn(`[send-email] GMAIL_USER / GMAIL_APP_PASSWORD secrets are not configured. Skipping event "${type}".`);
      return new Response(
        JSON.stringify({
          ok: true,
          skipped: true,
          message: 'GMAIL_USER & GMAIL_APP_PASSWORD secrets not configured yet.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const fromName = Deno.env.get('FROM_NAME') || settings.site_name || 'STACKYR Web';
    const fromHeader = `"${fromName.replace(/"/g, '')}" <${gmailUser}>`;
    const transporter = createTransporter({
      host: smtpHost,
      port: smtpPort,
      user: gmailUser,
      pass: gmailPass,
    });

    const baseUrl = siteUrl ? siteUrl.replace(/\/$/, '') : '';
    const results = [];

    if (type === 'order_created') {
      const orderCode = data.order_code || 'STK-NEW';
      const serviceTitle = data.service_title || data.service_slug || 'Custom Digital Product';
      const trackUrl = baseUrl
        ? `${baseUrl}/track?code=${encodeURIComponent(orderCode)}&email=${encodeURIComponent(data.client_email || '')}`
        : '';
      const adminOrdersUrl = baseUrl ? `${baseUrl}/admin/orders` : '';

      // 1. Client order confirmation
      if (data.client_email) {
        const clientHtml = wrapEmailLayout({
          siteName: settings.site_name,
          heading: 'Your Project Brief Is Locked In!',
          preheader: `Order ${orderCode} received by ${settings.site_name}`,
          ctaLabel: trackUrl ? 'Track Order Live' : '',
          ctaUrl: trackUrl,
          bodyHtml: `
            <p style="margin:0 0 12px;">Hi <strong style="color:#fff3e6;">${escapeHtml(data.client_name || 'there')}</strong>,</p>
            <p style="margin:0 0 16px;">Thank you for submitting your requirements to <strong style="color:#fff3e6;">${escapeHtml(settings.site_name)}</strong>. A senior product architect is reviewing your scope now.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#0a0908;border-radius:16px;border:1px solid #3a2d22;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;">
                  <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#a8998a;font-weight:600;">Order ID</div>
                  <div style="font-family:'Courier New',Consolas,monospace;font-size:20px;font-weight:700;color:#ff8a3d;margin-top:4px;">${escapeHtml(orderCode)}</div>
                  <div style="margin-top:10px;font-size:13px;line-height:20px;color:#cbb8a6;">
                    <strong style="color:#fff3e6;">Service:</strong> ${escapeHtml(serviceTitle)}<br/>
                    <strong style="color:#fff3e6;">Estimated Budget:</strong> ${escapeHtml(data.budget || 'To be confirmed')}${data.currency ? ` <span style="color:#ff8a3d;">(${escapeHtml(String(data.currency).toUpperCase())})</span>` : ''}<br/>
                    <strong style="color:#fff3e6;">Target Timeline:</strong> ${escapeHtml(data.timeline || 'Flexible')}
                  </div>
                </td>
              </tr>
            </table>
            <p style="margin:0;">Track live build milestones, confirmed quotes, and architect updates anytime using your Order ID and email address.</p>
          `,
        });

        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: data.client_email,
            subject: `[${orderCode}] Project Brief Received — ${settings.site_name}`,
            html: clientHtml,
            replyTo: settings.contact_email || gmailUser,
          })
        );
      }

      // 2. Admin new order alert
      const adminEmail = settings.admin_notification_email || settings.contact_email || gmailUser;
      if (adminEmail) {
        const adminHtml = wrapEmailLayout({
          siteName: settings.site_name,
          heading: `New Order Lead: ${orderCode}`,
          preheader: `New ${serviceTitle} inquiry from ${data.client_name}`,
          ctaLabel: adminOrdersUrl ? 'Open Admin Orders' : '',
          ctaUrl: adminOrdersUrl,
          bodyHtml: `
            <p style="margin:0 0 12px;">A new client order has arrived via the AI Order Studio.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background-color:#0a0908;border-radius:16px;border:1px solid #2b241e;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;font-size:13.5px;line-height:21px;color:#cbb8a6;">
                  <strong style="color:#fff3e6;">Client:</strong> ${escapeHtml(data.client_name)}<br/>
                  <strong style="color:#fff3e6;">Email:</strong> ${escapeHtml(data.client_email)}<br/>
                  <strong style="color:#fff3e6;">Phone / WhatsApp:</strong> ${escapeHtml(data.client_phone || 'Not provided')}<br/>
                  <strong style="color:#fff3e6;">Service:</strong> ${escapeHtml(serviceTitle)}<br/>
                  <strong style="color:#fff3e6;">Budget:</strong> ${escapeHtml(data.budget || 'N/A')} ${data.currency ? `<strong style="color:#ff8a3d;">(${escapeHtml(String(data.currency).toUpperCase())})</strong>` : ''} &bull; <strong style="color:#fff3e6;">Timeline:</strong> ${escapeHtml(data.timeline || 'N/A')}
                  ${data.currency === 'INR' && data.exchange_rate ? `<br/><strong style="color:#fff3e6;">Exchange Rate:</strong> 1 USD = ₹${escapeHtml(Number(data.exchange_rate).toFixed(2))}` : ''}
                </td>
              </tr>
            </table>
            <p style="font-weight:600;color:#fff3e6;margin:16px 0 4px;">Conversational Q&amp;A Summary</p>
            ${renderAnswersSummary(data.answers)}
          `,
        });

        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: adminEmail,
            subject: `New Order ${orderCode} (${serviceTitle}) — ${data.client_name}`,
            html: adminHtml,
            replyTo: data.client_email,
          })
        );
      }
    } else if (type === 'order_updated') {
      const orderCode = data.order_code || '';
      const trackUrl = baseUrl
        ? `${baseUrl}/track?code=${encodeURIComponent(orderCode)}&email=${encodeURIComponent(data.client_email || '')}`
        : '';

      if (data.client_email) {
        const emailAttachments = [];
        if (data.quotation_pdf_base64 && data.quotation_pdf_filename) {
          emailAttachments.push({
            filename: String(data.quotation_pdf_filename),
            content: String(data.quotation_pdf_base64),
            contentType: 'application/pdf',
          });
        }
        const hasPdf = emailAttachments.length > 0;

        const html = wrapEmailLayout({
          siteName: settings.site_name,
          heading: hasPdf ? `Quotation & Status Update — ${orderCode}` : `Update on Order ${orderCode}`,
          preheader: hasPdf
            ? `Status: ${data.status} — Official quotation PDF attached`
            : `Status: ${data.status}`,
          ctaLabel: trackUrl ? (hasPdf ? 'Review & Sign Quotation' : 'View Live Order Tracker') : '',
          ctaUrl: trackUrl,
          bodyHtml: `
            <p style="margin:0 0 12px;">Hi <strong style="color:#fff3e6;">${escapeHtml(data.client_name || 'there')}</strong>,</p>
            <p style="margin:0 0 16px;">Your project status on <strong style="color:#fff3e6;">${escapeHtml(settings.site_name)}</strong> has just been updated.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#0a0908;border-radius:16px;border:1px solid #3a2d22;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;">
                  <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#a8998a;font-weight:600;">Current Status</div>
                  <div style="font-size:20px;font-weight:700;color:#ff8a3d;margin-top:4px;">${escapeHtml(data.status)}</div>
                  ${
                    data.quote_amount !== null && data.quote_amount !== undefined && data.quote_amount !== ''
                      ? `<div style="margin-top:10px;font-size:14px;color:#fff3e6;"><strong>Confirmed Quote:</strong> ${escapeHtml(formatEmailMoney(data.quote_amount, data.quote_currency || 'INR'))} <span style="color:#a8998a;font-size:12px;">(${escapeHtml(String(data.quote_currency || 'INR').toUpperCase())})</span></div>`
                      : ''
                  }
                </td>
              </tr>
            </table>
            ${
              hasPdf
                ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background-color:#1a1410;border-radius:14px;border:1px solid #ff5a00;border-collapse:separate;">
                    <tr>
                      <td style="padding:14px 18px;font-size:13.5px;color:#fff3e6;">
                        <strong style="color:#ff8a3d;">&#128206; Official Quotation PDF Attached:</strong><br/>
                        <span style="color:#cbb8a6;font-size:12.5px;">${escapeHtml(data.quotation_pdf_filename)}</span>
                        <div style="margin-top:6px;font-size:12px;color:#a8998a;">Please review and digitally sign within 7 days to confirm &amp; approve your order.</div>
                        ${
                          data.quotation_pdf_url
                            ? `<div style="margin-top:8px;"><a href="${escapeHtml(data.quotation_pdf_url)}" style="color:#ff8a3d;font-weight:600;text-decoration:underline;font-size:13px;">Direct Download Link &rarr;</a></div>`
                            : ''
                        }
                      </td>
                    </tr>
                  </table>`
                : ''
            }
            ${
              data.admin_message
                ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background-color:#0a0908;border-radius:16px;border:1px solid #2b241e;border-collapse:separate;">
                    <tr>
                      <td style="padding:16px 18px;">
                        <div style="font-size:11px;font-weight:600;color:#a8998a;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Message from Your Architect</div>
                        <div style="color:#fff3e6;font-size:14px;line-height:22px;">${escapeHtml(data.admin_message)}</div>
                      </td>
                    </tr>
                  </table>`
                : ''
            }
          `,
        });

        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: data.client_email,
            subject: hasPdf
              ? `[${orderCode}] Official Quotation & Status: ${data.status} — ${settings.site_name}`
              : `[${orderCode}] Status Update: ${data.status} — ${settings.site_name}`,
            html,
            replyTo: settings.contact_email || gmailUser,
            attachments: emailAttachments,
          })
        );
      }
    } else if (type === 'contact_submitted') {
      const adminMessagesUrl = baseUrl ? `${baseUrl}/admin/messages` : '';

      // 1. Confirmation to sender
      if (data.email) {
        const clientHtml = wrapEmailLayout({
          siteName: settings.site_name,
          heading: 'We Received Your Message',
          preheader: `Thanks for reaching out to ${settings.site_name}`,
          ctaLabel: baseUrl ? 'Explore Services' : '',
          ctaUrl: baseUrl ? `${baseUrl}/services` : '',
          bodyHtml: `
            <p style="margin:0 0 12px;">Hi <strong style="color:#fff3e6;">${escapeHtml(data.name || 'there')}</strong>,</p>
            <p style="margin:0 0 16px;">Thanks for contacting <strong style="color:#fff3e6;">${escapeHtml(settings.site_name)}</strong>. Our team has received your message and will reply shortly.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background-color:#0a0908;border-radius:16px;border:1px solid #2b241e;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;font-size:14px;line-height:22px;color:#a8998a;">
                  &ldquo;${escapeHtml(data.message)}&rdquo;
                </td>
              </tr>
            </table>
          `,
        });
        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: data.email,
            subject: `We received your message — ${settings.site_name}`,
            html: clientHtml,
            replyTo: settings.contact_email || gmailUser,
          })
        );
      }

      // 2. Alert to admin
      const adminEmail = settings.admin_notification_email || settings.contact_email || gmailUser;
      if (adminEmail) {
        const adminHtml = wrapEmailLayout({
          siteName: settings.site_name,
          heading: 'New Contact Inquiry',
          preheader: `Message from ${data.name}`,
          ctaLabel: adminMessagesUrl ? 'Open Admin Inbox' : '',
          ctaUrl: adminMessagesUrl,
          bodyHtml: `
            <p style="margin:0 0 12px;">
              <strong style="color:#fff3e6;">Name:</strong> ${escapeHtml(data.name)}<br/>
              <strong style="color:#fff3e6;">Email:</strong> ${escapeHtml(data.email)}<br/>
              <strong style="color:#fff3e6;">Phone:</strong> ${escapeHtml(data.phone || 'Not provided')}
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background-color:#0a0908;border-radius:16px;border:1px solid #3a2d22;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;font-size:14px;line-height:22px;color:#fff3e6;">
                  ${escapeHtml(data.message)}
                </td>
              </tr>
            </table>
          `,
        });
        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: adminEmail,
            subject: `New Contact Message from ${data.name} — ${settings.site_name}`,
            html: adminHtml,
            replyTo: data.email,
          })
        );
      }
    } else if (type === 'contact_reply') {
      const targetEmail = String(data.to_email || '').trim().toLowerCase();
      const subjectLine = String(data.subject || `Re: Your inquiry — ${settings.site_name}`).trim();
      const replyBody = String(data.message || '').trim();

      if (!isValidEmailFormat(targetEmail) || !replyBody) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Recipient email and reply message are required.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const ALLOWED_ATT_MIMES = [
        'application/pdf',
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'image/gif',
      ];
      const replyAttachments = Array.isArray(data.attachments)
        ? data.attachments
            .filter((a) => a && a.filename && a.content)
            .slice(0, 5)
            .map((a) => ({
              filename: String(a.filename).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120),
              content: String(a.content),
              contentType: ALLOWED_ATT_MIMES.includes(String(a.contentType || '').toLowerCase())
                ? String(a.contentType).toLowerCase()
                : 'application/octet-stream',
            }))
        : [];

      const safeReplyHtml = escapeHtml(replyBody).replace(/\r?\n/g, '<br/>');
      const replyHtml = wrapEmailLayout({
        siteName: settings.site_name,
        heading: subjectLine,
        preheader: replyBody.slice(0, 120),
        ctaLabel: baseUrl ? 'Visit Website' : '',
        ctaUrl: baseUrl || '',
        bodyHtml: `
          <p style="margin:0 0 12px;">Hi <strong style="color:#fff3e6;">${escapeHtml(data.to_name || 'there')}</strong>,</p>
          <div style="margin:0 0 18px;font-size:14.5px;line-height:23px;color:#fff3e6;">
            ${safeReplyHtml}
          </div>
          ${
            replyAttachments.length > 0
              ? `<p style="margin:0 0 14px;font-size:12.5px;color:#ff8a3d;">&#128206; ${replyAttachments.length} attachment${replyAttachments.length > 1 ? 's' : ''} included (${replyAttachments.map((a) => escapeHtml(a.filename)).join(', ')}).</p>`
              : ''
          }
          ${
            data.original_message
              ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0 0;background-color:#0a0908;border-left:3px solid #ff5a00;border-radius:8px;border-collapse:separate;">
                  <tr>
                    <td style="padding:12px 16px;font-size:12.5px;line-height:19px;color:#a8998a;">
                      <div style="font-weight:600;color:#cbb8a6;margin-bottom:4px;">Your original message:</div>
                      ${escapeHtml(data.original_message).replace(/\r?\n/g, '<br/>')}
                    </td>
                  </tr>
                </table>`
              : ''
          }
        `,
      });

      results.push(
        await sendViaSmtp({
          transporter,
          from: fromHeader,
          to: targetEmail,
          subject: subjectLine,
          html: replyHtml,
          replyTo: settings.contact_email || gmailUser,
          attachments: replyAttachments,
        })
      );
    } else if (type === 'quotation_otp') {
      const orderCode = String(data.order_code || '').trim();
      const targetEmail = String(data.email || '').trim().toLowerCase();

      if (!orderCode || !isValidEmailFormat(targetEmail)) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Valid order code and email are required.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!supabaseAdmin) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Database service role not available.' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const otpCode = generateSecure6DigitOtp();
      const { data: otpRes, error: otpRpcErr } = await supabaseAdmin.rpc('create_quotation_otp', {
        p_order_code: orderCode,
        p_email: targetEmail,
        p_otp_code: otpCode,
      });

      if (otpRpcErr) {
        return new Response(
          JSON.stringify({ ok: false, error: otpRpcErr.message || 'Unable to create OTP.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!otpRes?.ok) {
        return new Response(
          JSON.stringify({ ok: false, error: otpRes?.error || 'Unable to generate quotation OTP.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const otpHtml = wrapEmailLayout({
        siteName: settings.site_name,
        heading: 'Verify Quotation Signature',
        preheader: `Your 6-digit OTP to confirm ${otpRes.quote_number || orderCode}`,
        bodyHtml: `
          <p style="margin:0 0 12px;">Hi <strong style="color:#fff3e6;">${escapeHtml(otpRes.client_name || 'there')}</strong>,</p>
          <p style="margin:0 0 16px;">Enter this one-time verification code to legally confirm and digitally sign quotation <strong style="color:#ff8a3d;">${escapeHtml(otpRes.quote_number || orderCode)}</strong> for order <strong style="color:#fff3e6;">${escapeHtml(orderCode)}</strong>.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#0a0908;border-radius:16px;border:1px solid #ff5a00;border-collapse:separate;">
            <tr>
              <td style="padding:18px 12px;text-align:center;">
                <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#a8998a;font-weight:600;margin-bottom:8px;">
                  Quotation Confirmation OTP
                </div>
                <div style="font-family:'Courier New',Consolas,Menlo,monospace;font-size:28px;line-height:34px;font-weight:700;letter-spacing:6px;color:#ff8a3d;white-space:nowrap;">
                  ${otpCode}
                </div>
              </td>
            </tr>
          </table>
          <p style="margin:0;font-size:12.5px;color:#a8998a;">This code expires in <strong style="color:#fff3e6;">10 minutes</strong> and can only be used once. If you did not initiate this approval, do not share this code.</p>
        `,
      });

      results.push(
        await sendViaSmtp({
          transporter,
          from: fromHeader,
          to: targetEmail,
          subject: `[${orderCode}] ${otpCode} — Verify Quotation Signature`,
          html: otpHtml,
          replyTo: settings.contact_email || gmailUser,
        })
      );
    } else if (type === 'quotation_approved') {
      const orderCode = data.order_code || '';
      const quoteNum = data.quote_number || `QTN-${orderCode}`;
      const trackUrl = baseUrl
        ? `${baseUrl}/track?code=${encodeURIComponent(orderCode)}&email=${encodeURIComponent(data.client_email || '')}`
        : '';
      const adminOrdersUrl = baseUrl ? `${baseUrl}/admin/orders` : '';
      const emailAttachments = [];
      if (data.quotation_pdf_base64 && data.quotation_pdf_filename) {
        emailAttachments.push({
          filename: String(data.quotation_pdf_filename),
          content: String(data.quotation_pdf_base64),
          contentType: 'application/pdf',
        });
      }

      // 1. Confirmation to Client with dual-signed PDF attached
      if (data.client_email) {
        const clientHtml = wrapEmailLayout({
          siteName: settings.site_name,
          heading: `Quotation Approved — ${orderCode}`,
          preheader: `Thank you! Your signed quotation ${quoteNum} is confirmed.`,
          ctaLabel: trackUrl ? 'Track Your Approved Order' : '',
          ctaUrl: trackUrl,
          bodyHtml: `
            <p style="margin:0 0 12px;">Hi <strong style="color:#fff3e6;">${escapeHtml(data.client_name || 'there')}</strong>,</p>
            <p style="margin:0 0 16px;">Your digital signature has been recorded and order <strong style="color:#ff8a3d;">${escapeHtml(orderCode)}</strong> is now officially <strong>Approved</strong>.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background-color:#0a0908;border-radius:16px;border:1px solid #10b981;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;font-size:13.5px;line-height:22px;color:#cbb8a6;">
                  <strong style="color:#34d399;">&#10004; Status: Approved &amp; Confirmed</strong><br/>
                  <strong style="color:#fff3e6;">Quotation:</strong> ${escapeHtml(quoteNum)}<br/>
                  <strong style="color:#fff3e6;">Grand Total:</strong> ${escapeHtml(data.grand_total_amount !== undefined ? formatEmailMoney(data.grand_total_amount, data.quote_currency || 'INR') : (data.grand_total || ''))}<br/>
                  <strong style="color:#fff3e6;">Signed At:</strong> ${escapeHtml(data.signed_at ? new Date(data.signed_at).toLocaleString() : '')}
                  ${
                    data.quotation_pdf_url
                      ? `<div style="margin-top:8px;"><a href="${escapeHtml(data.quotation_pdf_url)}" style="color:#ff8a3d;font-weight:600;text-decoration:underline;">Download Signed PDF &rarr;</a></div>`
                      : ''
                  }
                </td>
              </tr>
            </table>
            <p style="margin:0;">A countersigned copy of your quotation PDF is attached to this email for your records.</p>
          `,
        });

        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: data.client_email,
            subject: `[${orderCode}] Approved & Signed Copy — ${quoteNum}`,
            html: clientHtml,
            replyTo: settings.contact_email || gmailUser,
            attachments: emailAttachments,
          })
        );
      }

      // 2. Alert to Admin with dual-signed PDF attached
      const adminEmail = settings.admin_notification_email || settings.contact_email || gmailUser;
      if (adminEmail) {
        const adminHtml = wrapEmailLayout({
          siteName: settings.site_name,
          heading: `Client Approved Quote: ${orderCode}`,
          preheader: `${data.client_name} signed ${quoteNum} (${data.grand_total || ''})`,
          ctaLabel: adminOrdersUrl ? 'Open Admin Orders' : '',
          ctaUrl: adminOrdersUrl,
          bodyHtml: `
            <p style="margin:0 0 12px;"><strong style="color:#34d399;">Good news!</strong> Client <strong style="color:#fff3e6;">${escapeHtml(data.client_name)}</strong> has digitally signed and approved quotation <strong style="color:#ff8a3d;">${escapeHtml(quoteNum)}</strong>.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background-color:#0a0908;border-radius:16px;border:1px solid #2b241e;border-collapse:separate;">
              <tr>
                <td style="padding:16px 18px;font-size:13.5px;line-height:21px;color:#cbb8a6;">
                  <strong style="color:#fff3e6;">Order ID:</strong> ${escapeHtml(orderCode)}<br/>
                  <strong style="color:#fff3e6;">Signer:</strong> ${escapeHtml(data.client_name)} (${escapeHtml(data.client_email)})<br/>
                  <strong style="color:#fff3e6;">Approved Total:</strong> ${escapeHtml(data.grand_total_amount !== undefined ? formatEmailMoney(data.grand_total_amount, data.quote_currency || 'INR') : (data.grand_total || ''))}<br/>
                  <strong style="color:#fff3e6;">Status:</strong> Automatically updated to <strong style="color:#34d399;">Approved</strong>
                </td>
              </tr>
            </table>
            <p style="margin:0;">The dual-signed PDF (with both Authorized &amp; Client signatures + Stamp) is attached.</p>
          `,
        });

        results.push(
          await sendViaSmtp({
            transporter,
            from: fromHeader,
            to: adminEmail,
            subject: `APPROVED: ${orderCode} — ${quoteNum} signed by ${data.client_name}`,
            html: adminHtml,
            replyTo: data.client_email,
            attachments: emailAttachments,
          })
        );
      }
    } else {
      return new Response(
        JSON.stringify({ ok: false, error: `Unknown email event type: ${type}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, sent: results.length }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[send-email] SMTP Error:', err);
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Internal error sending email via SMTP' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
