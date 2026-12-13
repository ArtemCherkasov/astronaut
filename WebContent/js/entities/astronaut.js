// Player character: run/jump physics on top of App.Entity + App.Physics.
App.Astronaut = function(scene, options){
	options = options || {};

	var player = App.settings.player;

	App.Entity.call(this, {
		type: "player",
		x: options.x || 0,
		y: scene.groundY - player.height,
		width: player.width,
		height: player.height,
		z: player.z
	});

	this.scene = scene;
	this.image = options.image;

	this.facing = 1;
	this.frames = player.frames;
	this.frameIndex = this.frames.idle;
	this.walkIndex = 0;
	this.frameTime = 0;
	this.frameDuration = player.frameDuration;
	this.walkSpeed = player.walkSpeed;
	this.shootFrameDuration = player.shootFrameDuration;
	this.shootTimer = 0;

	this.vy = 0;
	this.grounded = false;
	this.platform = null;
	this.edgeInset = player.edgeInset;

	this.jumpSpeed = player.jumpSpeed;
	this.jumpCutSpeed = player.jumpCutSpeed;
	this.coyoteDuration = player.coyoteTime;
	this.coyoteTime = 0;
	this.jumpBufferDuration = player.jumpBuffer;
	this.jumpBuffer = 0;

	this.dropNudge = player.dropNudge;
	this.dropSpeed = player.dropSpeed;

	this.shootInterval = player.shootInterval;
	this.shootCooldown = 0;
};

App.Astronaut.prototype = Object.create(App.Entity.prototype);
App.Astronaut.prototype.constructor = App.Astronaut;

App.Astronaut.prototype.update = function(dt, input){
	var world = this.scene.world();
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

	this.x = App.clamp(this.x, 0, this.scene.width - this.width);

	if (input.wasPressed("jump")){
		this.jumpBuffer = this.jumpBufferDuration;
	}
	if (this.grounded){
		this.coyoteTime = this.coyoteDuration;
	}

	if (input.wasPressed("down") && this.grounded && this.platform && this.platform.oneWay){
		this.drop();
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

	this.platform = App.Physics.stepVertical(this, dt, world);
	this.grounded = this.platform !== null;

	if (input.isDown("fire") && this.shootCooldown <= 0){
		this.shoot();
	}

	this.updateFrame(dt, moving);
};

App.Astronaut.prototype.updateFrame = function(dt, moving){
	if (this.shootTimer > 0){
		this.shootTimer -= dt;
	}

	if (!this.grounded){
		this.frameIndex = (this.vy < 0) ? this.frames.jumpUp : this.frames.jumpDown;
		this.frameTime = 0;
		this.walkIndex = 0;
		return;
	}

	if (this.shootTimer > 0){
		this.frameIndex = this.frames.shoot;
		this.frameTime = 0;
		return;
	}

	if (!moving){
		this.frameIndex = this.frames.idle;
		this.frameTime = 0;
		this.walkIndex = 0;
		return;
	}

	this.frameTime += dt;
	if (this.frameTime >= this.frameDuration){
		this.frameTime -= this.frameDuration;
		this.walkIndex = (this.walkIndex + 1) % this.frames.walk.length;
	}

	this.frameIndex = this.frames.walk[this.walkIndex];
};

App.Astronaut.prototype.drop = function(){
	App.Physics.dropThrough(this, this.dropNudge, this.dropSpeed);

	this.grounded = false;
	this.platform = null;
	this.coyoteTime = 0;
	this.jumpBuffer = 0;
};

App.Astronaut.prototype.shoot = function(){
	var muzzleX = this.centerX() + this.facing * 36 - 16;
	var muzzleY = this.y + 62;

	this.scene.spawnBlaster(muzzleX, muzzleY, this.facing);
	this.shootCooldown = this.shootInterval;
	this.shootTimer = this.shootFrameDuration;
};

App.Astronaut.prototype.render = function(context, originX, originY){
	var screenX = Math.round(this.x - originX);
	var screenY = Math.round(this.y - originY);
	var surface = this.scene.surfaceBelow(this.centerX(), this.bottom());

	if (surface !== null){
		var gap = surface.y - this.bottom();
		var alpha = Math.max(0.08, 0.3 - gap / 700);
		var shadowY = Math.round(surface.y - originY) - 5;

		context.save();
		context.fillStyle = "rgba(0, 0, 0, " + alpha.toFixed(3) + ")";
		context.beginPath();
		context.ellipse(screenX + this.width / 2, shadowY, 44, 8, 0, 0, Math.PI * 2);
		context.fill();
		context.restore();
	}

	this.drawSprite(context, screenX, screenY);
};

App.Astronaut.prototype.drawSprite = function(context, screenX, screenY){
	var sourceX = this.frameIndex * this.width;

	context.save();

	if (this.facing < 0){
		context.translate(screenX + this.width, screenY);
		context.scale(-1, 1);
		context.drawImage(this.image, sourceX, 0, this.width, this.height, 0, 0, this.width, this.height);
	} else {
		context.drawImage(this.image, sourceX, 0, this.width, this.height, screenX, screenY, this.width, this.height);
	}

	context.restore();
};
