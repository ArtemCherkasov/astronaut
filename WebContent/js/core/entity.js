// Base class for everything that lives in a scene: world position, hitbox,
// draw order and a lifetime flag.
App.Entity = function(options){
	options = options || {};

	this.type = options.type || "entity";
	this.x = options.x || 0;
	this.y = options.y || 0;
	this.width = options.width || 0;
	this.height = options.height || 0;
	this.z = options.z || 0;
	this.alive = true;
};

App.Entity.prototype.update = function(dt, input){
};

App.Entity.prototype.render = function(context, originX, originY){
};

App.Entity.prototype.bottom = function(){
	return this.y + this.height;
};

App.Entity.prototype.right = function(){
	return this.x + this.width;
};

App.Entity.prototype.centerX = function(){
	return this.x + this.width / 2;
};

App.Entity.prototype.centerY = function(){
	return this.y + this.height / 2;
};

// Horizontal overlap with another box, negative when they are apart.
App.Entity.prototype.overlapX = function(other){
	return Math.min(this.right(), other.x + other.width) - Math.max(this.x, other.x);
};
