// Owns the canvas, the input state and the fixed-timestep loop. Scenes are
// swappable, so menus and level transitions are just setScene() calls.
App.Game = function(canvas, assets){
	var that = this;

	this.canvas = canvas;
	this.assets = assets || {};
	this.context = canvas.getContext("2d");
	this.context.imageSmoothingEnabled = false;

	canvas.width = App.settings.canvas.width;
	canvas.height = App.settings.canvas.height;

	this.input = new App.Input(App.settings.controls);
	this.scene = null;
	this.running = false;
	this.lastTime = null;
	this.accumulator = 0;

	this.onFrame = function(timestamp){
		that.tick(timestamp);
	};
};

App.Game.prototype.setScene = function(scene){
	this.scene = scene;
	this.accumulator = 0;
	return scene;
};

App.Game.prototype.start = function(){
	if (this.running){
		return;
	}
	this.running = true;
	this.lastTime = null;
	requestAnimationFrame(this.onFrame);
};

App.Game.prototype.stop = function(){
	this.running = false;
};

// One rendered frame: run as many fixed physics steps as the elapsed time
// allows, then draw once. Also the seam used by the headless tests.
App.Game.prototype.tick = function(timestamp){
	var loop = App.settings.loop;
	var delta, steps;

	if (!this.scene){
		return;
	}

	if (this.lastTime === null){
		this.lastTime = timestamp;
		delta = loop.step;				// first frame: advance one step so the scene draws immediately
	} else {
		delta = (timestamp - this.lastTime) / 1000;
		this.lastTime = timestamp;

		if (!(delta > 0)){
			delta = 0;						// negative or NaN (clock jump)
		} else if (delta > loop.maxFrameDelta){
			delta = loop.maxFrameDelta;
		}
	}

	this.accumulator += delta;
	steps = 0;

	while (this.accumulator >= loop.step && steps < loop.maxSteps){
		this.scene.update(loop.step, this.input);
		this.input.endFrame();
		this.accumulator -= loop.step;
		steps += 1;
	}

	this.scene.render();

	if (this.running){
		requestAnimationFrame(this.onFrame);
	}
};

// Boots the default level. Returns the game so tests (and the console) can reach it.
App.Game.start = function(canvas, assets){
	var game = new App.Game(canvas, assets);

	game.setScene(new App.Level1Scene({
		canvas: game.canvas,
		context: game.context,
		assets: game.assets
	}));
	game.start();

	App.game = game;
	return game;
};
