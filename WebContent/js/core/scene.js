// A scene owns the world: level geometry, entities, camera and rendering.
// Subclass it (see scenes/level1.js) to add levels, and it gets camera follow,
// draw ordering, dead-entity cleanup and the background viewport for free.
App.Scene = function(options){
	options = options || {};

	this.canvas = options.canvas;
	this.context = options.context;
	this.assets = options.assets || {};

	this.width = options.width || this.canvas.width;
	this.height = options.height || this.canvas.height;
	this.groundY = (options.groundY === undefined) ? this.height : options.groundY;
	this.ceilingY = options.ceilingY || 0;
	this.background = options.background || null;
	this.platforms = options.platforms || [];

	this.entities = [];

	this.camera = new App.Camera({
		viewWidth: this.canvas.width,
		viewHeight: this.canvas.height,
		followRate: App.settings.camera.followRate,
		verticalAnchor: App.settings.camera.verticalAnchor
	});
	this.camera.setBounds(this.width, this.height);

	this.worldData = {
		width: this.width,
		floorY: this.height,
		ceilingY: this.ceilingY,
		gravity: App.settings.physics.gravity,
		terminalFallSpeed: App.settings.physics.terminalFallSpeed,
		platforms: this.platforms
	};
};

// Everything physics needs, in one object that is never reallocated.
App.Scene.prototype.world = function(){
	return this.worldData;
};

App.Scene.prototype.add = function(entity){
	this.entities.push(entity);
	this.entities.sort(function(a, b){
		return a.z - b.z;
	});
	return entity;
};

App.Scene.prototype.remove = function(entity){
	var index = this.entities.indexOf(entity);
	if (index !== -1){
		this.entities.splice(index, 1);
	}
};

App.Scene.prototype.entitiesOfType = function(type){
	var found = [];
	var i;

	for (i = 0; i < this.entities.length; i++){
		if (this.entities[i].type === type){
			found.push(this.entities[i]);
		}
	}

	return found;
};

App.Scene.prototype.surfaceBelow = function(centerX, feetY){
	return App.Physics.surfaceBelow(this.platforms, centerX, feetY);
};

App.Scene.prototype.update = function(dt, input){
	var i;

	for (i = 0; i < this.entities.length; i++){
		this.entities[i].update(dt, input);
	}

	for (i = this.entities.length - 1; i >= 0; i--){
		if (!this.entities[i].alive){
			this.entities.splice(i, 1);
		}
	}

	this.camera.update(dt);
};

App.Scene.prototype.render = function(){
	var context = this.context;
	var viewX = this.camera.originX();
	var viewY = this.camera.originY();
	var i;

	context.clearRect(0, 0, this.canvas.width, this.canvas.height);

	if (this.background){
		this.renderBackground(viewX, viewY);
	}

	for (i = 0; i < this.entities.length; i++){
		this.entities[i].render(context, viewX, viewY);
	}
};

App.Scene.prototype.renderBackground = function(viewX, viewY){
	var imageWidth = this.background.width;
	var imageHeight = this.background.height;
	var sourceX = App.clamp(viewX, 0, Math.max(0, imageWidth - this.canvas.width));
	var sourceY = App.clamp(viewY, 0, Math.max(0, imageHeight - this.canvas.height));
	var sourceWidth = Math.min(this.canvas.width, imageWidth - sourceX);
	var sourceHeight = Math.min(this.canvas.height, imageHeight - sourceY);

	this.context.drawImage(
			this.background,
			sourceX, sourceY,
			sourceWidth, sourceHeight,
			0, 0,
			this.canvas.width, this.canvas.height
	);
};
