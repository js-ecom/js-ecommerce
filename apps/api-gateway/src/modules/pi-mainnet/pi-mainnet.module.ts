import { Module } from '@nestjs/common';
import { ExtensionsModule } from '../extensions/extensions.module';
import { PiMainnetController } from './pi-mainnet.controller';
import { PiMainnetService } from './pi-mainnet.service';

@Module({
  imports: [ExtensionsModule],
  controllers: [PiMainnetController],
  providers: [PiMainnetService],
  exports: [PiMainnetService],
})
export class PiMainnetModule {}
