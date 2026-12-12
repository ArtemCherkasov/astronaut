var Level_1 = function(canvas, backgroundImage, blasterImage){
	this.canvas = canvas;
	this.context = canvas.getContext("2d");
	this.context.imageSmoothingEnabled = false;

	this.width = 1600;
	this.height = 1280;
	this.groundY = 1232;
	this.ceilingY = 40;
	this.gravity = 1800;
	this.terminalFallSpeed = 1150;

	this.backgroundImage = backgroundImage;
	this.blasterImage = blasterImage;

	// Walkable surfaces: y is the surface itself, height is only the slab
	// thickness. Mirrors PLATFORMS in tools/build_tower.py - keep in sync.
	this.platforms = [
		{ x: 0, y: 1232, width: 1600, height: 48, oneWay: false },
		{ x: 120, y: 1032, width: 420, height: 48, oneWay: true },
		{ x: 620, y: 832, width: 440, height: 48, oneWay: true },
		{ x: 160, y: 632, width: 400, height: 48, oneWay: true },
		{ x: 640, y: 432, width: 440, height: 48, oneWay: true },
		{ x: 180, y: 232, width: 400, height: 48, oneWay: true }
	];

	this.camera = { x: 0, y: 0 };
	this.cameraVerticalAnchor = 0.62;
	this.cameraFollowRate = 7;

	this.follow = null;
	this.sceneObjects = [];
	this.projectiles = [];
}

Level_1.prototype.addSceneObjects = function(object){
	this.sceneObjects.push(object);
	if (!this.follow){
		this.follow = object;
	}
}

Level_1.prototype.spawnBlaster = function(x, y, direction){
	var blaster = new Blaster(this, this.blasterImage);
	blaster.spawn(x, y, direction);
	this.projectiles.push(blaster);
	return blaster;
}

Level_1.prototype.update = function(dt, input){
	var i, object;

	for (i = 0; i < this.sceneObjects.length; i++){
		this.sceneObjects[i].update(dt, input);
	}

	for (i = this.projectiles.length - 1; i >= 0; i--){
		object = this.projectiles[i];
		object.update(dt);
		if (!object.alive){
			this.projectiles.splice(i, 1);
		}
	}

	this.updateCamera(dt);

	if (input.endFrame){
		input.endFrame();
	}
}

Level_1.prototype.cameraTarget = function(){
	var target = { x: this.camera.x, y: this.camera.y };
	var maxX = Math.max(0, this.width - this.canvas.width);
	var maxY = Math.max(0, this.height - this.canvas.height);

	if (this.follow){
		target.x = this.follow.x + this.follow.width / 2 - this.canvas.width / 2;
		target.y = this.follow.y + this.follow.height / 2 - this.canvas.height * this.cameraVerticalAnchor;
	}

	target.x = Math.max(0, Math.min(maxX, target.x));
	target.y = Math.max(0, Math.min(maxY, target.y));

	return target;
}

Level_1.prototype.snapCamera = function(){
	var target = this.cameraTarget();
	this.camera.x = target.x;
	this.camera.y = target.y;
}

Level_1.prototype.updateCamera = function(dt){
	var target = this.cameraTarget();
	var k = Math.min(1, dt * this.cameraFollowRate);

	this.camera.x += (target.x - this.camera.x) * k;
	this.camera.y += (target.y - this.camera.y) * k;
}

Level_1.prototype.surfaceBelow = function(centerX, feetY){
	var best = null;
	var i, platform;

	for (i = 0; i < this.platforms.length; i++){
		platform = this.platforms[i];
		if (centerX < platform.x || centerX > platform.x + platform.width){
			continue;
		}
		if (platform.y < feetY - 1){
			continue;
		}
		if (best === null || platform.y < best){
			best = platform.y;
		}
	}

	return best;
}

Level_1.prototype.render = function(){
	var context = this.context;
	var maxX = Math.max(0, this.backgroundImage.width - this.canvas.width);
	var maxY = Math.max(0, this.backgroundImage.height - this.canvas.height);
	var cameraX = Math.max(0, Math.min(maxX, Math.round(this.camera.x)));
	var cameraY = Math.max(0, Math.min(maxY, Math.round(this.camera.y)));
	var i;

	context.clearRect(0, 0, this.canvas.width, this.canvas.height);
	context.drawImage(
			this.backgroundImage,										//img
			cameraX,													//sx	left edge of the visible part of the level
			cameraY,													//sy
			Math.min(this.canvas.width, this.backgroundImage.width - cameraX),	//swidth
			Math.min(this.canvas.height, this.backgroundImage.height - cameraY),	//sheight
			0,															//x
			0,															//y
			this.canvas.width,											//width
			this.canvas.height											//height
	);

	for (i = 0; i < this.sceneObjects.length; i++){
		this.sceneObjects[i].render(context, cameraX, cameraY);
	}

	for (i = 0; i < this.projectiles.length; i++){
		this.projectiles[i].render(context, cameraX, cameraY);
	}
}
