# Reference

This is a reference of all the functions and variables available in LiveCodeLab.

## Matrix

### Move

**Inlinable**

#### Args

    xMove: Number (optional)
    yMove: Number (optional)
    zMove: Number (optional)

### Scale

**Inlinable**

#### Args

    xScale: Number (optional)
    yScale: Number (optional)
    zScale: Number (optional)

### Rotate

**Inlinable**

#### Args

    xRotation: Number (optional)
    yRotation: Number (optional)
    zRotation: Number (optional)

### Bigger

**Inlinable**

### Smaller

**Inlinable**

### Push Matrix

### Pop Matrix

### Reset Matrix

### Discard Pushed Matrix


## Shape

### Box

**Inlinable**

#### Args

    xSize: Number (optional)
    ySize: Number (optional)
    zSize: Number (optional)

### Ball

**Inlinable**

#### Args

    xSize: Number (optional)
    ySize: Number (optional)
    zSize: Number (optional)


### Ball Detail

### Peg

**Inlinable**

#### Args

    xSize: Number (optional)
    ySize: Number (optional)
    zSize: Number (optional)

### Rect

**Inlinable**

#### Args

    xSize: Number (optional)
    ySize: Number (optional)
    zSize: Number (optional)

### Line

**Inlinable**

#### Args

    xSize: Number (optional)
    ySize: Number (optional)
    zSize: Number (optional)


## Shape Color

### Image and video textures

`image "https://example.com/image.png"` and
`video "https://example.com/video.mp4"` apply media to subsequent filled
rectangles, boxes, pegs and balls using their existing texture coordinates.
Videos play muted, looping and inline. Lines are not textured.

The texture resets each frame. An indented or inline block limits it to that
block; a later `fill` clears it. Set fill alpha before the media command to
control opacity. Texture colors are not tinted by fill; lighting still applies.
`noFill` prevents the textured fill from being drawn.

```text
fill 255, 180
image "https://example.com/image.png"
box
fill red
ball
```

The existing fill remains visible while media loads or if it fails. Use direct
image or video file URLs, not video-platform page URLs. The media host must
allow cross-origin access for WebGL; a public URL alone is not sufficient.
Browser codec and autoplay restrictions apply, and HTTPS pages cannot load
insecure HTTP media.

### Fill

**Inlinable**

### No Fill

**Inlinable**

### Stroke

**Inlinable**

### No Stroke

**Inlinable**

### Stroke Size


## Value

### Beat

### Pulse

### Wave

### Time

**Variable**

### Beat

### Frame

**Variable**


## Lighting

### Lights

### No Lights

### Ambient Light


## Background

### Background

### Simple Gradient


## Animation

### FPS

### Reset FPS

### Animation Style

#### Normal

**Variable**

#### Paint Over

**Variable**

#### Motion Blur

**Variable**


## Audio

### Play

### BPM
    bpm: Number
    bpmShift: Number

## Colour

## Math
