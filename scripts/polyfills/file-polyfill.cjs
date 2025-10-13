(function(){
  if (typeof globalThis.File === 'undefined') {
    try {
      const BlobCtor = globalThis.Blob || require('buffer').Blob;
      class _File extends BlobCtor {
        constructor(chunks = [], name = '', options = {}) {
          super(chunks, options);
          this.name = name;
          this.lastModified = options.lastModified ?? Date.now();
        }
      }
      globalThis.File = _File;
    } catch {
      globalThis.File = class {};
    }
  }
})();
