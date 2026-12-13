// Two-axis camera: follows an entity, clamps to the world bounds and only
// rounds at draw time (rounding `x`/`y` would stall the smooth follow).
App.Camera = function(options){
	options = options || {};

	this.x = 0;
	this.y = 0;
	this.viewWidth = options.viewWidth || 0;
	this.viewHeight = options.viewHeight || 0;
	this.followRate = options.followRate || 7;
	this.verticalAnchor = (options.verticalAnchor === undefined) ? 0.5 : options.verticalAnchor;
	this.boundsWidth = this.viewWidth;
	this.boundsHeight = this.viewHeight;
	this.target = null;
};

App.Camera.prototype.setBounds = function(width, height){
	this.boundsWidth = width;
	this.boundsHeight = height;
};

App.Camera.prototype.follow = function(entity){
	this.target = entity;
};

App.Camera.prototype.targetPosition = function(){
	var maxX = Math.max(0, this.boundsWidth - this.viewWidth);
	var maxY = Math.max(0, this.boundsHeight - this.viewHeight);
	var x = this.x;
	var y = this.y;

	if (this.target){
		x = this.target.centerX() - this.viewWidth / 2;
		y = this.target.centerY() - this.viewHeight * this.verticalAnchor;
	}

	return {
		x: App.clamp(x, 0, maxX),
		y: App.clamp(y, 0, maxY)
	};
};

App.Camera.prototype.snap = function(){
	var target = this.targetPosition();
	this.x = target.x;
	this.y = target.y;
};

App.Camera.prototype.update = function(dt){
	var target = this.targetPosition();
	var factor = Math.min(1, dt * this.followRate);

	this.x = App.lerp(this.x, target.x, factor);
	this.y = App.lerp(this.y, target.y, factor);
};

// Integer, clamped origin of the visible window - everything drawn in world
// space subtracts these.
App.Camera.prototype.originX = function(){
	return App.clamp(Math.round(this.x), 0, Math.max(0, this.boundsWidth - this.viewWidth));
};

App.Camera.prototype.originY = function(){
	return App.clamp(Math.round(this.y), 0, Math.max(0, this.boundsHeight - this.viewHeight));
};
