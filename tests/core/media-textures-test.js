/* global describe, it, beforeEach, afterEach */

import assert from 'assert';

const MediaTextures = require('../../src/app/core/media-textures');
const GraphicsCommands = require('../../src/app/core/graphics-commands');

describe('Media textures', function() {
  let originalDocument, originalThree, elements, messages, media;

  beforeEach(function() {
    originalDocument = global.document;
    originalThree = global.THREE;
    elements = [];
    messages = [];
    global.THREE = {
      Texture: function(image) {
        this.image = image;
        this.dispose = () => { this.disposed = true; };
      },
      LinearFilter: 1,
      ClampToEdgeWrapping: 2,
    };
    global.document = {
      createElement(type) {
        const element = {
          type,
          HAVE_CURRENT_DATA: 2,
          readyState: 2,
          setAttribute() {},
          removeAttribute() {},
          load() {},
          pause() { this.pauseCount = (this.pauseCount || 0) + 1; },
          play() {
            this.playCount = (this.playCount || 0) + 1;
            return { then: (success, failure) => { this.rejectPlay = failure; } };
          },
        };
        elements.push(element);
        return element;
      },
    };
    media = new MediaTextures({ emit: (name, message) => messages.push(message) });
  });

  afterEach(function() {
    global.document = originalDocument;
    global.THREE = originalThree;
  });

  it('shares image loads and disposes inactive resources without accepting stale callbacks', function() {
    media.beginFrame();
    const image = media.select('image', 'https://example.com/a.png');
    assert.strictEqual(media.select('image', 'https://example.com/a.png'), image);
    assert.equal(elements.length, 1);
    assert.equal(image.element.crossOrigin, 'anonymous');
    const onload = image.element.onload;
    onload();
    assert.equal(image.state, 'ready');
    assert.equal(image.texture.needsUpdate, true);

    media.beginFrame();
    image.lastUsed -= 6000;
    media.finishFrame();
    assert.equal(image.texture.disposed, true);
    image.state = 'loading';
    onload();
    assert.equal(image.state, 'loading');
  });

  it('updates, pauses and resumes videos and ignores stale playback rejections', function() {
    media.beginFrame();
    const video = media.select('video', 'https://example.com/a.mp4');
    const oldRejection = video.element.rejectPlay;
    assert.equal(video.element.muted, true);
    assert.equal(video.element.loop, true);
    assert.equal(video.element.playsInline, true);
    video.element.onloadeddata();
    media.finishFrame();
    assert.equal(video.texture.needsUpdate, true);

    media.beginFrame();
    media.finishFrame();
    assert.equal(video.paused, true);
    media.beginFrame();
    media.select('video', video.url);
    assert.equal(video.element.playCount, 2);
    oldRejection(new Error('interrupted'));
    assert.equal(video.state, 'ready');
    video.element.rejectPlay(new Error('blocked'));
    media.finishFrame();
    assert.equal(video.state, 'error');
    assert.ok(/autoplay/.test(messages[messages.length - 1]));
    media.clear();
    assert.equal(video.texture.disposed, true);
    assert.equal(messages[messages.length - 1], '');
  });

  it('reports invalid and failed media without repeating errors each frame', function() {
    media.beginFrame();
    assert.equal(media.select('image', ''), null);
    media.finishFrame();
    assert.ok(/URL/.test(messages[0]));
    media.beginFrame();
    const image = media.select('image', 'https://example.com/missing');
    image.element.onerror();
    media.finishFrame();
    const count = messages.length;
    media.beginFrame();
    media.select('image', image.url);
    media.finishFrame();
    assert.equal(messages.length, count);
    media.retryFailed();
    assert.equal(image.texture.disposed, true);
    media.beginFrame();
    assert.notStrictEqual(media.select('image', image.url), image);
  });

  it('does not report failures from media abandoned by a new sketch', function() {
    media.beginFrame();
    const image = media.select('image', 'https://example.com/old.png');
    media.retryFailed();
    image.element.onerror();
    assert.deepEqual(messages, []);
    media.finishFrame();
    assert.deepEqual(messages, []);
  });

  it('restores textures across scoped media and fill commands', function() {
    const graphics = Object.create(GraphicsCommands.prototype);
    graphics.mediaTextures = media;
    graphics.fillStack = [];
    graphics.colourFunctions = {
      color: () => 0xffffffff,
      alphaZeroToOne: () => 1,
    };
    graphics.angleColor = -123;
    graphics.defaultNormalFill = false;
    graphics.currentFillColor = 1;
    graphics.currentFillAlpha = 1;
    graphics.doFill = true;
    media.beginFrame();
    graphics.media('image', 'https://example.com/one.png');
    const first = graphics.currentTexture;
    graphics.media('video', 'https://example.com/two.mp4', () => {
      assert.notStrictEqual(graphics.currentTexture, first);
      graphics.fill(255, () => {
        assert.strictEqual(graphics.currentTexture, null);
      });
      assert.equal(graphics.currentTexture.type, 'video');
    });
    assert.strictEqual(graphics.currentTexture, first);
    graphics.fill(255);
    assert.strictEqual(graphics.currentTexture, null);
  });

  it('keeps texture state inside a scoped noFill and restores it afterwards', function() {
    const graphics = Object.create(GraphicsCommands.prototype);
    Object.assign(graphics, {
      mediaTextures: media,
      fillStack: [],
      doFill: true,
      defaultNormalFill: false,
      currentFillColor: 1,
      currentFillAlpha: 1,
    });
    media.beginFrame();
    graphics.media('image', 'https://example.com/a.png');
    const selected = graphics.currentTexture;
    graphics.noFill(() => {
      assert.equal(graphics.doFill, false);
      assert.strictEqual(graphics.currentTexture, selected);
    });
    assert.equal(graphics.doFill, true);
    assert.strictEqual(graphics.currentTexture, selected);
  });

  it('does not suppress textures in a child of a lit line', function() {
    const graphics = Object.create(GraphicsCommands.prototype);
    const texture = { state: 'ready' };
    Object.assign(graphics, {
      liveCodeLabCoreInstance: { lightSystem: { lightsAreOn: true } },
      currentTexture: texture,
      currentStrokeSize: 1,
      doFill: true,
      rect: (a, b, c, block) => {
        assert.equal(graphics.suppressTexture, true);
        block();
      },
    });
    graphics.line(1, null, null, () => {
      assert.strictEqual(graphics.currentTexture, texture);
      assert.ok(!graphics.suppressTexture);
    });
    assert.ok(!graphics.suppressTexture);
  });

  it('updates pooled materials when switching textures, strokes and lighting', function() {
    class Matrix {
      copy() { return this; }
      multiply() { return this; }
      makeScale() { return this; }
    }
    class Material {
      constructor() {
        this.color = { setHex: value => { this.hex = value; } };
        this.map = null;
      }
    }
    class Mesh {
      constructor() { this.matrix = new Matrix(); }
    }
    Object.assign(global.THREE, {
      Matrix4: Matrix,
      MeshNormalMaterial: Material,
      MeshBasicMaterial: Material,
      MeshLambertMaterial: Material,
      FlatShading: 1,
    });
    const graphics = Object.create(GraphicsCommands.prototype);
    Object.assign(graphics, {
      primitiveTypes: { line: 1 },
      objectPools: [[]],
      objectsUsedInFrameCounts: [0],
      geometriesBank: [{}],
      threeJsSystem: { scene: { add() {} } },
      liveCodeLabCoreInstance: { lightSystem: { lightsAreOn: false } },
      matrixCommands: { getWorldMatrix: () => new Matrix() },
      currentStrokeSize: 1,
      doTheSpinThingy: false,
      exclusionPrincipleWobble: false,
      angleColor: -1,
    });
    const properties = {
      primitiveType: 0,
      detailLevel: 0,
      threeObjectConstructor: Mesh,
      sidedness: 1,
    };
    const draw = (stroke, alpha = 1) => {
      graphics.objectsUsedInFrameCounts[0] = 0;
      graphics.createObjectIfNeededAndDressWithCorrectMaterial(
        1, 1, 1, properties, stroke, 0x123456, alpha, false
      );
      return graphics.objectPools[0][0].threejsObject3D.material;
    };
    graphics.currentTexture = { state: 'ready', texture: {} };
    draw(false);
    const mapped = draw(false, 0.5);
    assert.strictEqual(mapped.map, graphics.currentTexture.texture);
    assert.equal(mapped.hex, 0xffffff);
    assert.equal(mapped.opacity, 0.5);
    assert.equal(mapped.transparent, true);
    assert.strictEqual(draw(true).map, null);
    graphics.liveCodeLabCoreInstance.lightSystem.lightsAreOn = true;
    assert.strictEqual(draw(false).map, graphics.currentTexture.texture);
    graphics.liveCodeLabCoreInstance.lightSystem.lightsAreOn = false;
    graphics.currentTexture = null;
    assert.strictEqual(draw(false).map, null);
    assert.equal(draw(false).transparent, false);
  });
});
