class MediaTextures
  constructor: (@eventRouter) ->
    @entries = {}
    @message = ''
    @invalidMessage = ''

  beginFrame: ->
    @invalidMessage = ''
    entry.used = false for key, entry of @entries

  select: (type, url) ->
    unless typeof url is 'string' and /^https?:\/\/\S+$/i.test(url)
      @invalidMessage = "#{type} requires a direct HTTP or HTTPS URL"
      return null

    key = "#{type}:#{url}"
    entry = @entries[key]
    unless entry?
      entry =
        key: key
        type: type
        url: url
        used: true
        state: 'loading'
        lastUsed: Date.now()
        disposed: false
      @entries[key] = entry
      @load(entry)
    entry.used = true
    entry.lastUsed = Date.now()
    if entry.type is 'video' and entry.paused and entry.state isnt 'error'
      entry.paused = false
      @play(entry)
    entry

  load: (entry) ->
    element = document.createElement(if entry.type is 'video' then 'video' else 'img')
    entry.element = element
    texture = new THREE.Texture(element)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.generateMipmaps = false
    entry.texture = texture
    element.crossOrigin = 'anonymous'
    element.onerror = =>
      @fail(entry, "Could not load #{entry.type}. Check the URL, CORS, network and browser format support.")

    if entry.type is 'image'
      element.onload = =>
        return if entry.disposed
        entry.state = 'ready'
        texture.needsUpdate = true
        @report()
    else
      element.muted = true
      element.loop = true
      element.autoplay = true
      element.playsInline = true
      element.setAttribute('playsinline', '')
      element.preload = 'auto'
      element.onloadeddata = =>
        return if entry.disposed or entry.state is 'error'
        entry.state = 'ready'
        @report()
    element.src = entry.url
    @play(entry) if entry.type is 'video'

  play: (entry) ->
    entry.playAttempt = (entry.playAttempt or 0) + 1
    attempt = entry.playAttempt
    try
      result = entry.element.play()
      if result? and typeof result.then is 'function'
        result.then null, (error) =>
          return if entry.disposed or entry.paused or entry.playAttempt isnt attempt
          @fail(entry, "Could not play video. Check browser autoplay policy, CORS and format support.")
    catch error
      @fail(entry, "Could not play video. Check browser autoplay policy, CORS and format support.")

  fail: (entry, message) ->
    return if entry.disposed
    entry.state = 'error'
    entry.error = message
    if entry.type is 'video'
      entry.element.pause()
      entry.paused = true
    @report()

  report: ->
    message = @invalidMessage
    unless message
      for key, entry of @entries when entry.used and entry.state is 'error'
        message = entry.error
        break
    if message isnt @message
      @message = message
      @eventRouter.emit('media-texture-error', message)

  finishFrame: ->
    now = Date.now()
    inactive = []
    for key, entry of @entries
      if entry.used
        if entry.type is 'video' and entry.state is 'ready' and
            entry.element.readyState >= entry.element.HAVE_CURRENT_DATA
          entry.texture.needsUpdate = true
      else
        if entry.type is 'video' and not entry.paused
          entry.paused = true
          entry.playAttempt += 1
          entry.element.pause()
        if now - entry.lastUsed > 5000
          @dispose(entry)
        else
          inactive.push(entry)

    inactive.sort (a, b) -> a.lastUsed - b.lastUsed
    while inactive.length > 32
      @dispose(inactive.shift())
    @report()

  retryFailed: ->
    for key, entry of @entries when entry.state is 'error'
      @dispose(entry)
    @beginFrame()
    @report()

  dispose: (entry) ->
    return if entry.disposed
    entry.disposed = true
    element = entry.element
    element.onload = null
    element.onerror = null
    element.onloadeddata = null
    if entry.type is 'video'
      element.pause()
      element.removeAttribute('src')
      element.load()
    else
      element.removeAttribute('src')
    entry.texture.dispose()
    delete @entries[entry.key]

  clear: ->
    @dispose(entry) for key, entry of @entries
    @invalidMessage = ''
    @report()

module.exports = MediaTextures
