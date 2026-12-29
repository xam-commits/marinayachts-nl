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
      fake(opts, { success: false, data: { message: 'This form is not active yet, so your message was not sent. Please contact us on WhatsApp or by phone: +34 662 66 03 11.', errors: [], data: [] } });
      return;
    }
    console.warn('[clone] unhandled ajax action:', action, d.slice(0, 200));
  });
})(window.jQuery);
