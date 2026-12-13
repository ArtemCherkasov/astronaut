// Level 1 scene: wires level data to the generic App.Scene and spawns the player.
App.Level1Scene = function(options){
	var level = App.levels.level1;

	App.Scene.call(this, {
		canvas: options.canvas,
		context: options.context,
		assets: options.assets,
		width: level.width,
		height: level.height,
		groundY: level.groundY,
		ceilingY: level.ceilingY,
		platforms: level.platforms,
		background: options.assets[level.background]
	});

	this.level = level;
	this.player = new App.Astronaut(this, {
		image: options.assets.astronaut,
		x: level.spawnX
	});

	this.add(this.player);
	this.camera.follow(this.player);
	this.camera.snap();
};

App.Level1Scene.prototype = Object.create(App.Scene.prototype);
App.Level1Scene.prototype.constructor = App.Level1Scene;

// Weapon spawn point: the astronaut only knows "fire", the scene owns the pool.
App.Level1Scene.prototype.spawnBlaster = function(x, y, direction){
	var blaster = new App.Blaster(this, this.assets.blaster);

	blaster.fire(x, y, direction);
	return this.add(blaster);
};
