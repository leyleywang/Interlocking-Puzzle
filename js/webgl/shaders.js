const Shaders = {
    vertexShaderSource: `
        attribute vec3 a_position;
        attribute vec2 a_texCoord;
        attribute vec3 a_normal;
        
        uniform mat4 u_modelViewMatrix;
        uniform mat4 u_projectionMatrix;
        uniform mat4 u_textureMatrix;
        
        varying vec2 v_texCoord;
        varying vec3 v_normal;
        varying vec3 v_position;
        
        void main() {
            v_texCoord = (u_textureMatrix * vec4(a_texCoord, 0.0, 1.0)).xy;
            v_normal = (u_modelViewMatrix * vec4(a_normal, 0.0)).xyz;
            
            vec4 position = u_modelViewMatrix * vec4(a_position, 1.0);
            v_position = position.xyz;
            gl_Position = u_projectionMatrix * position;
        }
    `,
    
    fragmentShaderSource: `
        precision mediump float;
        
        varying vec2 v_texCoord;
        varying vec3 v_normal;
        varying vec3 v_position;
        
        uniform sampler2D u_texture;
        uniform vec3 u_lightDirection;
        uniform vec3 u_ambientColor;
        uniform float u_shadowStrength;
        uniform float u_highlightStrength;
        uniform float u_pieceDepth;
        uniform bool u_useTexture;
        uniform vec4 u_color;
        
        void main() {
            vec4 texColor;
            if (u_useTexture) {
                texColor = texture2D(u_texture, v_texCoord);
                texColor.a *= u_color.a;
            } else {
                texColor = u_color;
            }
            
            gl_FragColor = texColor;
        }
    `,
    
    createShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    },
    
    createProgram(gl, vertexShader, fragmentShader) {
        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
        }
        return program;
    },
    
    createDefaultProgram(gl) {
        const vertexShader = this.createShader(gl, gl.VERTEX_SHADER, this.vertexShaderSource);
        const fragmentShader = this.createShader(gl, gl.FRAGMENT_SHADER, this.fragmentShaderSource);
        
        return this.createProgram(gl, vertexShader, fragmentShader);
    }
};
