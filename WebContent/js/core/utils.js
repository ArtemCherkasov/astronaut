App.clamp = function(value, min, max){
	if (value < min){
		return min;
	}
	if (value > max){
		return max;
	}
	return value;
};

App.lerp = function(from, to, factor){
	return from + (to - from) * factor;
};
