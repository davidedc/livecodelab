###
## The BuzzAudioApi uses Buzz for audio functionality where necessary
## It only supports sample playback
###

buzz = require 'buzz'

class BuzzAudioApi

  constructor: () ->
    @samples = {}

  loadSample: (name, path) =>
    @samples[name] = new buzz.sound(path, {
      formats: ['ogg', 'mp3']
    }).load()

  play: (name) =>
    @samples[name].play()

module.exports = BuzzAudioApi

