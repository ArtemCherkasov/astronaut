// Blaster bolt: straight-flight projectile that dies at the level bounds.
App.Blaster = function(scene, image){
	var projectile = App.settings.projectile;

	App.Entity.call(this, {
		type: "projectile",
		width: projectile.width,
		height: projectile.height,
		z: projectile.z
	});

	this.scene = scene;
	this.image = image;
	this.speed = projectile.speed;
	this.direction = 1;
	this.alive = false;
};

App.Blaster.prototype = Object.create(App.Entity.prototype);
App.Blaster.prototype.constructor = App.Blaster;

App.Blaster.prototype.fire = function(x, y, direction){
	this.x = x;
	this.y = y - this.height / 2;
	this.direction = direction;
	this.alive = true;
};

App.Blaster.prototype.update = function(dt){
	this.x += this.speed * this.direction * dt;

	if (this.x < -this.width || this.x > this.scene.width){
		this.alive = false;
	}
};

App.Blaster.prototype.render = function(context, originX, originY){
	if (!this.alive){
		return;
	}

	var screenX = Math.round(this.x - originX);
	var screenY = Math.round(this.y - originY);
	var centerX = screenX + this.width / 2;
	var centerY = screenY + this.height / 2;
	var glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, 34);

	glow.addColorStop(0, "rgba(255, 236, 120, 0.45)");
	glow.addColorStop(1, "rgba(255, 236, 120, 0)");

	context.save();
	context.fillStyle = glow;
	context.fillRect(centerX - 34, centerY - 34, 68, 68);
	context.drawImage(this.image, screenX, screenY, this.width, this.height);
	context.restore();
};
