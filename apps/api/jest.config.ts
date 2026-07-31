import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    // Nest 데코레이터 메타데이터 지원을 위해 데코레이터 옵션을 명시
    '^.+\\.ts$': [
      'ts-jest',
      { tsconfig: { experimentalDecorators: true, emitDecoratorMetadata: true } },
    ],
  },
  moduleNameMapper: {
    // 워크스페이스 패키지는 ESM dist를 export하므로, 테스트에서는 TS 소스로 직접 매핑한다
    '^@nullops/contracts$': '<rootDir>/../../../packages/contracts/src/index.ts',
    '^@nullops/database$': '<rootDir>/../../../packages/database/src/index.ts',
    // NodeNext 스타일의 '.js' 확장자 상대 import를 TS 소스로 해석한다
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testEnvironment: 'node',
};

export default config;
