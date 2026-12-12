var Blaster = function(level, image){
	this.level = level;
	this.image = image;

	this.width = 32;
	this.height = 32;
	this.speed = 760;

	this.x = 0;
	this.y = 0;
	this.direction = 1;
	this.alive = false;
}

Blaster.prototype.spawn = function(x, y, direction){
	this.x = x;
	this.y = y - this.height / 2;
	this.direction = direction;
	this.alive = true;
}

Blaster.prototype.update = function(dt){
	this.x += this.speed * this.direction * dt;

	if (this.x < -this.width || this.x > this.level.width){
		this.alive = false;
	}
}

Blaster.prototype.render = function(context, cameraX, cameraY){
	if (!this.alive){
		return;
	}

	var screenX = Math.round(this.x - cameraX);
	var screenY = Math.round(this.y - cameraY);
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
}
