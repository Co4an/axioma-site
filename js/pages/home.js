(function (global) {
  'use strict';

  function bootHome() {
    var Axioma = global.Axioma || {};
    var content = global.AXIOMA_CONTENT || { articles: [], cases: [] };
    var catalog = Axioma.catalog || {};

    if (Axioma.initLiquidGlassNav) Axioma.initLiquidGlassNav();
    if (Axioma.initTaglineReveal) Axioma.initTaglineReveal();

    var readerModal = Axioma.createReaderModal
      ? Axioma.createReaderModal(content)
      : null;

    if (Axioma.initEcosystem) Axioma.initEcosystem(catalog);
    if (Axioma.initCockpit) Axioma.initCockpit();
    if (Axioma.initEnclave) Axioma.initEnclave(catalog);
    if (Axioma.initServicesAndCases) Axioma.initServicesAndCases(catalog, content, readerModal);
    if (Axioma.initKnowledgeIndex) Axioma.initKnowledgeIndex(content, readerModal);
    if (Axioma.initConversion) Axioma.initConversion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootHome);
  } else {
    bootHome();
  }
})(window);
