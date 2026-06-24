import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TokenHelper } from './helpers/token.helper.js';
import { EventService } from './utils/event.service.js';
import { GeminiService } from './services/gemini.service.js';

@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [TokenHelper, EventService, GeminiService],
  exports: [TokenHelper, EventService, GeminiService, JwtModule],
})
export class CommonModule {}
