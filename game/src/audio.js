// Wayang Wings — synthesised sound. Every noise in the game is made live
// with WebAudio oscillators and filtered noise: no audio files, no network.
(function () {
  'use strict';
  var WW = window.WW = window.WW || {};

  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
    this.muted = false;
    this.started = false;
  }

  SoundEngine.prototype.unlock = function () {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startEngine();
    this.started = true;
  };

  SoundEngine.prototype.startEngine = function () {
    var ctx = this.ctx;
    // Propeller drone: a low sawtooth through a soft low-pass filter.
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 62;
    var engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(engineFilter);
    engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();

    // Wind: looping white noise, band-passed, level follows airspeed.
    var len = ctx.sampleRate * 2;
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    var windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 780;
    windFilter.Q.value = 0.55;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    noise.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    noise.start();
  };

  // Called every frame while flying; throttle and speed are 0..1-ish.
  SoundEngine.prototype.setFlight = function (throttle, speedKnots, flying) {
    if (!this.started) return;
    var t = this.ctx.currentTime;
    var engineLevel = flying ? 0.035 + throttle * 0.075 : 0;
    var windLevel = flying ? Math.min(0.09, speedKnots / 1600) : 0;
    this.engineGain.gain.setTargetAtTime(engineLevel, t, 0.12);
    this.windGain.gain.setTargetAtTime(windLevel, t, 0.18);
    this.engineOsc.frequency.setTargetAtTime(52 + throttle * 58, t, 0.15);
  };

  SoundEngine.prototype.tone = function (freq, when, dur, type, level, slideTo) {
    if (!this.started) return;
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(level || 0.16, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  };

  SoundEngine.prototype.ringChime = function (combo) {
    if (!this.started) return;
    var t = this.ctx.currentTime;
    var base = 659.25 * Math.pow(1.0594631, Math.min(combo, 8));
    this.tone(base, t, 0.34, 'sine', 0.2);
    this.tone(base * 1.5, t + 0.07, 0.4, 'sine', 0.16);
    this.tone(base * 2, t + 0.14, 0.5, 'triangle', 0.12);
  };

  SoundEngine.prototype.lanternChime = function () {
    if (!this.started) return;
    var t = this.ctx.currentTime;
    this.tone(987.77, t, 0.3, 'triangle', 0.14);
    this.tone(1318.5, t + 0.09, 0.42, 'triangle', 0.12);
  };

  SoundEngine.prototype.missBuzz = function () {
    if (!this.started) return;
    var t = this.ctx.currentTime;
    this.tone(196, t, 0.28, 'square', 0.05, 147);
  };

  SoundEngine.prototype.thunder = function () {
    if (!this.started) return;
    var ctx = this.ctx;
    var t = ctx.currentTime;
    var len = ctx.sampleRate * 0.9;
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(90, t + 0.85);
    var gain = ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    this.tone(73.4, t, 0.7, 'sine', 0.22, 49);
  };

  SoundEngine.prototype.fanfare = function (won) {
    if (!this.started) return;
    var t = this.ctx.currentTime;
    var notes = won ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 329.63, 261.63, 196];
    for (var i = 0; i < notes.length; i++) {
      this.tone(notes[i], t + i * 0.16, 0.55, 'triangle', 0.17);
      this.tone(notes[i] / 2, t + i * 0.16, 0.55, 'sine', 0.08);
    }
  };

  SoundEngine.prototype.click = function () {
    if (!this.started) return;
    this.tone(880, this.ctx.currentTime, 0.08, 'triangle', 0.1);
  };

  SoundEngine.prototype.toggleMute = function () {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  };

  WW.SoundEngine = SoundEngine;
})();
