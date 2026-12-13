// Keyboard state with edge detection. Bindings come from App.settings.controls,
// so a key can be remapped without touching gameplay code.
App.Input = function(controls, target){
	this.bindings = {};
	this.keys = {};
	this.pressed = {};
	this.target = target || window;

	this.buildBindings(controls);
	this.attach();
};

App.Input.prototype.buildBindings = function(controls){
	var name, i;

	for (name in controls){
		if (!controls.hasOwnProperty(name)){
			continue;
		}
		for (i = 0; i < controls[name].codes.length; i++){
			this.bindings[controls[name].codes[i]] = name;
		}
	}
};

App.Input.prototype.attach = function(){
	var that = this;

	this.onKeyDown = function(event){
		var action = that.bindings[event.keyCode];
		if (!action){
			return;
		}
		if (!that.keys[action]){
			that.pressed[action] = true;		// auto-repeat must not re-trigger a jump
		}
		that.keys[action] = true;
		if (event.preventDefault){
			event.preventDefault();
		}
	};

	this.onKeyUp = function(event){
		var action = that.bindings[event.keyCode];
		if (action){
			that.keys[action] = false;
		}
	};

	this.onBlur = function(){
		that.clear();
	};

	this.target.addEventListener("keydown", this.onKeyDown, false);
	this.target.addEventListener("keyup", this.onKeyUp, false);
	this.target.addEventListener("blur", this.onBlur, false);
};

App.Input.prototype.detach = function(){
	this.target.removeEventListener("keydown", this.onKeyDown, false);
	this.target.removeEventListener("keyup", this.onKeyUp, false);
	this.target.removeEventListener("blur", this.onBlur, false);
};

App.Input.prototype.isDown = function(action){
	return this.keys[action] === true;
};

App.Input.prototype.wasPressed = function(action){
	return this.pressed[action] === true;
};

// Called by the game loop after every fixed update step.
App.Input.prototype.endFrame = function(){
	this.pressed = {};
};

App.Input.prototype.clear = function(){
	this.keys = {};
	this.pressed = {};
};
