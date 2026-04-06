// Test setup for IndexedDB mocking
const { indexedDB, IDBKeyRange } = require('fake-indexeddb');

global.indexedDB = indexedDB;
global.IDBKeyRange = IDBKeyRange;

// Polyfill for structuredClone (required by fake-indexeddb)
if (typeof global.structuredClone === 'undefined') {
  global.structuredClone = (obj) => {
    return JSON.parse(JSON.stringify(obj));
  };
}

// Load PhotoManager class globally for tests
require('./js/photo-manager.js');

// Mock File and FileReader for browser APIs
global.File = class File {
  constructor(parts, filename, options = {}) {
    this.parts = parts;
    this.name = filename;
    this.type = options.type || '';
    this.size = parts.reduce((acc, part) => acc + (typeof part === 'string' ? part.length : part.byteLength || 0), 0);
  }
};

global.FileReader = class FileReader {
  readAsDataURL(blob) {
    setTimeout(() => {
      // Simple mock - just return a data URL
      const base64 = Buffer.from(blob.parts.join('')).toString('base64');
      this.result = `data:${blob.type};base64,${base64}`;
      if (this.onloadend) this.onloadend();
      if (this.onload) this.onload({ target: { result: this.result } });
    }, 0);
  }
};

global.Image = class Image {
  constructor() {
    this.width = 800;
    this.height = 600;
  }
  
  set src(value) {
    this._src = value;
    setTimeout(() => {
      if (this.onload) this.onload();
    }, 0);
  }
  
  get src() {
    return this._src;
  }
};

// Mock canvas for image compression
global.HTMLCanvasElement.prototype.getContext = function() {
  return {
    drawImage: jest.fn(),
    canvas: this
  };
};

global.HTMLCanvasElement.prototype.toBlob = function(callback, type, quality) {
  setTimeout(() => {
    callback(new Blob(['mock-blob'], { type: type || 'image/jpeg' }));
  }, 0);
};

global.HTMLCanvasElement.prototype.toDataURL = function(type, quality) {
  return 'data:image/jpeg;base64,mockbase64data';
};

global.Blob = class Blob {
  constructor(parts, options = {}) {
    this.parts = parts;
    this.type = options.type || '';
    this.size = parts.reduce((acc, part) => acc + (typeof part === 'string' ? part.length : part.byteLength || 0), 0);
  }
};
