const Renderer = {
    gl: null,
    canvas: null,
    program: null,
    textures: {},
    width: 0,
    height: 0,
    
    attributes: {
        position: null,
        texCoord: null,
        normal: null
    },
    
    uniforms: {
        modelViewMatrix: null,
        projectionMatrix: null,
        textureMatrix: null,
        texture: null,
        lightDirection: null,
        ambientColor: null,
        shadowStrength: null,
        highlightStrength: null,
        pieceDepth: null,
        useTexture: null,
        color: null
    },
    
    lightDirection: [0.3, 0.5, 1.0],
    ambientColor: [0.1, 0.1, 0.15],
    
    init(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error('Canvas element not found');
            return false;
        }
        
        this.gl = this.canvas.getContext('webgl', { 
            antialias: CONFIG.RENDERING.ANTI_ALIASING,
            alpha: true,
            premultipliedAlpha: false
        });
        
        if (!this.gl) {
            console.error('WebGL not supported');
            return false;
        }
        
        this.program = Shaders.createDefaultProgram(this.gl);
        if (!this.program) {
            return false;
        }
        
        this.getLocations();
        this.resize();
        this.setupState();
        
        window.addEventListener('resize', () => this.resize());
        
        return true;
    },
    
    getLocations() {
        const gl = this.gl;
        const program = this.program;
        
        this.attributes.position = gl.getAttribLocation(program, 'a_position');
        this.attributes.texCoord = gl.getAttribLocation(program, 'a_texCoord');
        this.attributes.normal = gl.getAttribLocation(program, 'a_normal');
        
        this.uniforms.modelViewMatrix = gl.getUniformLocation(program, 'u_modelViewMatrix');
        this.uniforms.projectionMatrix = gl.getUniformLocation(program, 'u_projectionMatrix');
        this.uniforms.textureMatrix = gl.getUniformLocation(program, 'u_textureMatrix');
        this.uniforms.texture = gl.getUniformLocation(program, 'u_texture');
        this.uniforms.lightDirection = gl.getUniformLocation(program, 'u_lightDirection');
        this.uniforms.ambientColor = gl.getUniformLocation(program, 'u_ambientColor');
        this.uniforms.shadowStrength = gl.getUniformLocation(program, 'u_shadowStrength');
        this.uniforms.highlightStrength = gl.getUniformLocation(program, 'u_highlightStrength');
        this.uniforms.pieceDepth = gl.getUniformLocation(program, 'u_pieceDepth');
        this.uniforms.useTexture = gl.getUniformLocation(program, 'u_useTexture');
        this.uniforms.color = gl.getUniformLocation(program, 'u_color');
    },
    
    resize() {
        const container = this.canvas.parentElement;
        this.width = container.clientWidth;
        this.height = container.clientHeight;
        
        this.canvas.width = this.width * window.devicePixelRatio;
        this.canvas.height = this.height * window.devicePixelRatio;
        
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    },
    
    setupState() {
        const gl = this.gl;
        
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.95, 0.97, 0.98, 1.0);
    },
    
    createTexture(image, key) {
        const gl = this.gl;
        const texture = gl.createTexture();
        
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        
        this.textures[key] = texture;
        return texture;
    },
    
    createOrthoMatrix(left, right, bottom, top, near, far) {
        return new Float32Array([
            2 / (right - left), 0, 0, 0,
            0, 2 / (top - bottom), 0, 0,
            0, 0, -2 / (far - near), 0,
            -(right + left) / (right - left),
            -(top + bottom) / (top - bottom),
            -(far + near) / (far - near),
            1
        ]);
    },
    
    createModelViewMatrix(x, y, z, rotation = 0, scaleX = 1, scaleY = 1) {
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        
        return new Float32Array([
            scaleX * cos, scaleX * sin, 0, 0,
            -scaleY * sin, scaleY * cos, 0, 0,
            0, 0, 1, 0,
            x, y, z, 1
        ]);
    },
    
    createTextureMatrix(offsetX, offsetY, scaleX, scaleY) {
        return new Float32Array([
            scaleX, 0, 0, 0,
            0, scaleY, 0, 0,
            0, 0, 1, 0,
            offsetX, offsetY, 0, 1
        ]);
    },
    
    createVertexBuffer(data) {
        const gl = this.gl;
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        return buffer;
    },
    
    createIndexBuffer(data) {
        const gl = this.gl;
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data), gl.STATIC_DRAW);
        return buffer;
    },
    
    clear() {
        this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    },
    
    beginRender() {
        const gl = this.gl;
        
        gl.useProgram(this.program);
        
        const projectionMatrix = this.createOrthoMatrix(
            0, this.width,
            this.height, 0,
            -1000, 1000
        );
        
        gl.uniformMatrix4fv(this.uniforms.projectionMatrix, false, projectionMatrix);
        gl.uniform3fv(this.uniforms.lightDirection, this.lightDirection);
        gl.uniform3fv(this.uniforms.ambientColor, this.ambientColor);
        gl.uniform1f(this.uniforms.shadowStrength, CONFIG.RENDERING.SHADOW_STRENGTH);
        gl.uniform1f(this.uniforms.highlightStrength, CONFIG.RENDERING.HIGHLIGHT_STRENGTH);
        gl.uniform1f(this.uniforms.pieceDepth, CONFIG.PUZZLE.PIECE_DEPTH);
    },
    
    renderMesh(vertexBuffer, texCoordBuffer, normalBuffer, indexBuffer, indexCount, 
                modelViewMatrix, textureMatrix, textureKey, zIndex = 0) {
        const gl = this.gl;
        
        gl.uniformMatrix4fv(this.uniforms.modelViewMatrix, false, modelViewMatrix);
        gl.uniformMatrix4fv(this.uniforms.textureMatrix, false, textureMatrix);
        
        if (textureKey && this.textures[textureKey]) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this.textures[textureKey]);
            gl.uniform1i(this.uniforms.texture, 0);
            gl.uniform1i(this.uniforms.useTexture, 1);
        } else {
            gl.uniform1i(this.uniforms.useTexture, 0);
            gl.uniform4f(this.uniforms.color, 0.8, 0.8, 0.8, 1.0);
        }
        
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        gl.enableVertexAttribArray(this.attributes.position);
        gl.vertexAttribPointer(this.attributes.position, 3, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
        gl.enableVertexAttribArray(this.attributes.texCoord);
        gl.vertexAttribPointer(this.attributes.texCoord, 2, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
        gl.enableVertexAttribArray(this.attributes.normal);
        gl.vertexAttribPointer(this.attributes.normal, 3, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    }
};
