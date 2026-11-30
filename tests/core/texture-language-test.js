/* global describe, it */

import assert from 'assert';
import parser from '../../src/app/languages/livelangv2/grammar';
import { run } from '../../src/app/languages/livelangv2/interpreter';

const Compiler = require('../../src/app/languages/livelangv1/compiler');

describe('Texture command syntax', function() {
  const url = 'https://example.com/a.png?x=1';

  it('compiles a URL and nested shape in the default language', function() {
    const compiler = new Compiler({});
    const result = compiler.compileCode(`image "${url}"\n  box`);
    assert.equal(result.status, 'parsed', String(result.error));
    let seen;
    const previousImage = global.image;
    const previousBox = global.box;
    global.image = (value, block) => { seen = value; block(); };
    global.box = () => { seen += ' box'; };
    try {
      result.program();
      assert.equal(seen, `${url} box`);
    } finally {
      global.image = previousImage;
      global.box = previousBox;
    }
  });

  it('compiles inline image and video commands in the default language', function() {
    const compiler = new Compiler({});
    for (const command of ['image', 'video']) {
      const result = compiler.compileCode(`${command} "${url}" box`);
      assert.equal(result.status, 'parsed', String(result.error));
      let seen;
      const previousCommand = global[command];
      const previousBox = global.box;
      global[command] = (value, block) => { seen = value; block(); };
      global.box = () => { seen += ' box'; };
      try {
        result.program();
        assert.equal(seen, `${url} box`);
      } finally {
        global[command] = previousCommand;
        global.box = previousBox;
      }
    }
  });

  it('interprets scoped video commands in the second language', function() {
    let seen;
    const scope = {
      video: { type: 'builtin', func: (value, block) => { seen = value; block(); } },
      box: { type: 'builtin', func: () => { seen += ' box'; } },
    };
    const program = parser.parse(`video "${url}"\n\tbox`, {
      functionNames: ['video', 'box'],
      inlinableFunctions: ['video', 'box'],
    });
    run(program, scope);
    assert.equal(seen, `${url} box`);
  });

  it('interprets inline image commands in the second language', function() {
    let seen;
    const scope = {
      image: { type: 'builtin', func: (value, block) => { seen = value; block(); } },
      box: { type: 'builtin', func: () => { seen += ' box'; } },
    };
    const program = parser.parse(`image "${url}" box`, {
      functionNames: ['image', 'box'],
      inlinableFunctions: ['image', 'box'],
    });
    run(program, scope);
    assert.equal(seen, `${url} box`);
  });
});
