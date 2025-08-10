import resolve from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import dts from 'rollup-plugin-dts';

const commonConfig = {
  input: 'src/index.ts',
  external: ['jquery'
    ],
  plugins: [
    resolve(),
    typescript({
      tsconfig: './tsconfig.json',
      declaration: false,
        })
    ]
};

export default [
    // UMD build
    {
    ...commonConfig,
    output: {
      file: 'dist/knob-rotator.js',
      format: 'umd',
      name: 'KnobRotator',
      globals: {
        jquery: '$'
            },
      sourcemap: true
        }
    },
    // ES Module build
    {
    ...commonConfig,
    output: {
      file: 'dist/knob-rotator.esm.js',
      format: 'es',
      sourcemap: true
        }
    },
    // Minified UMD build
    {
    ...commonConfig,
    output: {
      file: 'dist/knob-rotator.min.js',
      format: 'umd',
      name: 'KnobRotator',
      globals: {
        jquery: '$'
            },
      sourcemap: true,
      compact: true
        }
    },
    // Type definitions
    {
    input: 'src/index.ts',
    output: {
      file: 'dist/knob-rotator.d.ts',
      format: 'es'
        },
    plugins: [dts()
        ]
    }
];