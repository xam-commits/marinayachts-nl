/* Local clone shim: answers the WordPress AJAX calls the original site makes,
   from static files, so the clone works without a server. Nothing is sent anywhere. */
(function ($) {
  if (!$) return;
  function asString(d) {
    if (!d) return '';
    if (typeof d === 'string') return d;
    if (typeof FormData !== 'undefined' && d instanceof FormData) {
      var p = new URLSearchParams();
      d.forEach(function (v, k) { if (typeof v === 'string') p.append(k, v); });
      return p.toString();
    }
    try { return $.param(d); } catch (e) { return ''; }
  }
  function fake(opts, payload) {
    opts.url = 'data:application/json,' + encodeURIComponent(JSON.stringify(payload));
    opts.type = 'GET'; opts.method = 'GET'; opts.data = null; opts.processData = false;
  }
  /* Contact forms -> FormSubmit (e-mail). Inserted into shim.js by build_vercel.py. */
  var FORM_CODE = '';
  var CONTACT = 'Please contact us on WhatsApp or by phone: +34 662 66 03 11.';
  function sendForm(opts, p) {
    if (!FORM_CODE) {
      fake(opts, { success: false, data: { message: 'This form is not active yet, so your message was not sent. ' + CONTACT, errors: [], data: [] } });
      return;
    }
    var out = { _subject: 'Website enquiry marinayachts.nl', _template: 'table', _captcha: 'false' };
    p.forEach(function (v, k) {
      var m = /^form_fields\[([^\]]+)\]/.exec(k);
      if (!m || !v) return;
      var id = m[1], el = document.getElementById('form-field-' + id);
      if (el && el.type === 'checkbox') return;
      var label = id === 'name' || id === 'email' || id === 'message' ? id : ((el && el.placeholder) || id.replace(/_/g, ' ')).trim();
      out[label] = out[label] ? out[label] + ', ' + v : v;
    });
    out.page = location.origin + location.pathname;
    opts.url = (window.__formTestUrl || 'https://formsubmit.co/ajax/') + FORM_CODE;
    opts.type = opts.method = 'POST';
    opts.crossDomain = true;
    opts.contentType = 'application/json';
    opts.processData = false;
    opts.data = JSON.stringify(out);
    opts.headers = { Accept: 'application/json' };
    opts.dataType = 'json';
    var onError = opts.error;
    if (typeof onError === 'function') opts.error = function (xhr) {
      onError.call(this, xhr, 'Your message was not sent. ' + CONTACT);
    };
    opts.dataFilter = function (raw) {
      var r = {};
      try { r = JSON.parse(raw); } catch (e) { /* treated as not sent */ }
      var ok = String(r.success) === 'true';
      return JSON.stringify({ success: ok, data: {
        message: ok ? 'Thank you, your message has been sent.' : 'Your message was not sent. ' + CONTACT, errors: [], data: [] } });
    };
  }
  $.ajaxPrefilter(function (opts) {
    var d = asString(opts.data);
    if (!/(^|&)action=/.test(d)) return;
    var p = new URLSearchParams(d);
    var action = p.get('action');
    if (action === 'jet_engine_ajax' && p.get('handler') === 'listing_load_more') {
      var key = location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '__') || 'home';
      opts.url = '/_clone/ajax/' + key + '/' + p.get('page_settings[element_id]') + '-' + p.get('page_settings[page]') + '.json';
      opts.type = 'GET'; opts.method = 'GET'; opts.data = null; opts.processData = false;
      return;
    }
    if (action === 'elementor_pro_forms_send_form') {
      sendForm(opts, p);
      return;
    }
    console.warn('[clone] unhandled ajax action:', action, d.slice(0, 200));
  });
})(window.jQuery);
