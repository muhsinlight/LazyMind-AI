import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TokenHelper } from './helpers/token.helper.js';
import { GeminiService } from './services/gemini.service.js';

@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [TokenHelper, GeminiService],
  exports: [TokenHelper, GeminiService, JwtModule],
})
export class CommonModule {}
