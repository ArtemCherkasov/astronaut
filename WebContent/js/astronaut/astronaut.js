var Astronaut = function(options){

	this.level = options.level;
	this.image = options.image;

	this.width = 128;
	this.height = 128;
	this.frameCount = 7;			// 6 walk frames + 1 airborne frame
	this.walkFrameCount = 6;		// the walk cycle must never reach the air frame
	this.airFrameIndex = 6;

	this.x = 200;
	this.y = this.level.groundY - this.height;

	this.facing = 1;
	this.frameIndex = 0;
	this.frameTime = 0;
	this.frameDuration = 0.09;
	this.walkSpeed = 240;
	this.shootCooldown = 0;
	this.shootInterval = 0.25;

	this.vy = 0;
	this.grounded = false;
	this.platform = null;

	this.jumpSpeed = 960;			// apex = jumpSpeed^2 / (2 * gravity) ~ 256 px
	this.jumpCutSpeed = 480;		// releasing the key early cuts the jump
	this.coyoteDuration = 0.10;
	this.jumpBufferDuration = 0.12;
	this.coyoteTime = 0;
	this.jumpBuffer = 0;
	this.dropNudge = 2;
	this.dropSpeed = 60;
	this.edgeInset = 12;			// px of the collision box that must overlap a slab
}

Astronaut.prototype.update = function(dt, input){
	var moving = false;

	this.shootCooldown -= dt;
	if (this.coyoteTime > 0){
		this.coyoteTime -= dt;
	}
	if (this.jumpBuffer > 0){
		this.jumpBuffer -= dt;
	}

	if (input.isDown("left") && !input.isDown("right")){
		this.facing = -1;
		this.x -= this.walkSpeed * dt;
		moving = true;
	} else if (input.isDown("right")){
		this.facing = 1;
		this.x += this.walkSpeed * dt;
		moving = true;
	}

	this.x = Math.max(0, Math.min(this.level.width - this.width, this.x));

	if (input.wasPressed("jump")){
		this.jumpBuffer = this.jumpBufferDuration;
	}
	if (this.grounded){
		this.coyoteTime = this.coyoteDuration;
	}

	if (input.wasPressed("down") && this.grounded && this.platform && this.platform.oneWay){
		this.startDrop();
	} else if (this.jumpBuffer > 0 && (this.grounded || this.coyoteTime > 0)){
		this.vy = -this.jumpSpeed;
		this.grounded = false;
		this.platform = null;
		this.jumpBuffer = 0;
		this.coyoteTime = 0;
	}

	if (!input.isDown("jump") && this.vy < -this.jumpCutSpeed){
		this.vy = -this.jumpCutSpeed;
	}

	this.integrateVertical(dt);

	if (!this.grounded){
		this.frameIndex = this.airFrameIndex;
		this.frameTime = 0;
	} else if (moving){
		if (this.frameIndex >= this.walkFrameCount){
			this.frameIndex = 0;		// landed straight into a walk cycle
		}
		this.frameTime += dt;
		if (this.frameTime >= this.frameDuration){
			this.frameTime -= this.frameDuration;
			this.frameIndex = (this.frameIndex + 1) % this.walkFrameCount;
		}
	} else {
		this.frameIndex = 0;
		this.frameTime = 0;
	}

	if (input.isDown("fire") && this.shootCooldown <= 0){
		this.shoot();
	}
}

Astronaut.prototype.integrateVertical = function(dt){
	var previousBottom = this.y + this.height;
	var newBottom;
	var best = null;
	var i, platform, overlap;

	this.vy += this.level.gravity * dt;
	if (this.vy > this.level.terminalFallSpeed){
		this.vy = this.level.terminalFallSpeed;
	}

	this.y += this.vy * dt;

	if (this.y < this.level.ceilingY){
		this.y = this.level.ceilingY;
		if (this.vy < 0){
			this.vy = 0;
		}
	}

	newBottom = this.y + this.height;

	if (this.vy >= 0){
		for (i = 0; i < this.level.platforms.length; i++){
			platform = this.level.platforms[i];
			if (newBottom < platform.y){
				continue;
			}
			if (platform.oneWay && previousBottom > platform.y){
				continue;
			}
			overlap = Math.min(this.x + this.width, platform.x + platform.width) - Math.max(this.x, platform.x);
			if (overlap < this.edgeInset){
				continue;
			}
			if (best === null || platform.y < best.y){
				best = platform;
			}
		}
	}

	if (best !== null){
		this.y = best.y - this.height;
		this.vy = 0;
		this.grounded = true;
		this.platform = best;
	} else {
		this.grounded = false;
		this.platform = null;
	}

	if (this.y + this.height > this.level.height){
		this.y = this.level.height - this.height;
		this.vy = 0;
	}
}

Astronaut.prototype.startDrop = function(){
	this.grounded = false;
	this.platform = null;
	this.coyoteTime = 0;
	this.jumpBuffer = 0;
	this.y += this.dropNudge;
	this.vy = Math.max(this.vy, this.dropSpeed);
}

Astronaut.prototype.shoot = function(){
	var muzzleX = this.x + this.width / 2 + this.facing * 36 - 16;
	var muzzleY = this.y + 62;

	this.level.spawnBlaster(muzzleX, muzzleY, this.facing);
	this.shootCooldown = this.shootInterval;
}

Astronaut.prototype.render = function(context, cameraX, cameraY){
	var screenX = Math.round(this.x - cameraX);
	var screenY = Math.round(this.y - cameraY);
	var feetY = this.y + this.height;
	var surfaceY = this.level.surfaceBelow(this.x + this.width / 2, feetY);

	if (surfaceY !== null){
		var alpha = Math.max(0.08, 0.3 - (surfaceY - feetY) / 700);
		context.save();
		context.fillStyle = "rgba(0, 0, 0, " + alpha.toFixed(3) + ")";
		context.beginPath();
		context.ellipse(screenX + this.width / 2, Math.round(surfaceY - cameraY) - 5, 44, 8, 0, 0, Math.PI * 2);
		context.fill();
		context.restore();
	}

	context.save();
	if (this.facing < 0){
		context.translate(screenX + this.width, screenY);
		context.scale(-1, 1);
		context.drawImage(
				this.image,
				this.frameIndex * this.width,	//sx
				0,								//sy
				this.width,						//swidth
				this.height,					//sheight
				0,								//x
				0,								//y
				this.width,						//width
				this.height						//height
		);
	} else {
		context.drawImage(
				this.image,
				this.frameIndex * this.width,	//sx
				0,								//sy
				this.width,						//swidth
				this.height,					//sheight
				screenX,						//x
				screenY,						//y
				this.width,						//width
				this.height						//height
		);
	}
	context.restore();
}
