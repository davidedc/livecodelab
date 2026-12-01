###
## The WebAudioApi uses the Web Audio Api for audio functionality
## It supports more stuff than the Buzz Api
###

class WebAudioApi

  constructor: (AudioContext) ->
    @context = new AudioContext()
    @soundout = @context.destination
    @samples = {}
    @resumeOnUserGestures()

  ###
  Autoplay policies start the AudioContext "suspended", and Safari can
  later move it to "interrupted". It can only be resumed from inside a
  user-gesture handler, so try on every gesture while it is not running.
  ###
  resumeOnUserGestures: ->
    resume = =>
      if @context.state isnt 'running' and @context.resume?
        @context.resume()?.catch?(-> )
    for eventName in ['pointerdown', 'mousedown', 'touchend', 'keydown']
      document.addEventListener(eventName, resume, true)

  loadSample: (name, path) =>
    url = path
    request = new XMLHttpRequest()
    request.open('GET', url, true)
    request.responseType = 'arraybuffer'

    request.onload = () =>
      @context.decodeAudioData(
        request.response,
        (buffer) => @samples[name] = buffer,
        () -> console.log('error loading sample', name)
      )

    request.send()

  play: (name) =>
    # Sounds started on a suspended context would pile up and all go
    # off at once when it resumes, so skip them instead.
    if @context.state? and @context.state isnt 'running'
      return
    if (@samples[name])
      #console.log('play: ', name)
      buffer = @samples[name]
      source = @context.createBufferSource()
      source.buffer = buffer
      source.connect(@soundout)
      source.start(0)

module.exports = WebAudioApi

