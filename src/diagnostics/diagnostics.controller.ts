import { Controller, Get, Logger } from '@nestjs/common';
import axios from 'axios';
import * as os from 'os';

@Controller('diagnostics')
export class DiagnosticsController {
  private readonly logger = new Logger(DiagnosticsController.name);

  @Get()
  async getDiagnostics() {
    const base = {
      hostname: os.hostname(),
      platform: process.platform,
      pid: process.pid,
      uptimeSeconds: Math.floor(process.uptime()),
      memory: process.memoryUsage(),
      networkInterfaces: os.networkInterfaces(),
      env: {
        NODE_ENV: process.env.NODE_ENV,
        PORT: process.env.PORT,
      },
      timestamp: new Date().toISOString(),
    };

    try {
      const res = await axios.get('http://ip-api.com/json', { timeout: 3000 });
      const geo = res.data || {};
      const publicIp = geo.query || geo.ip || null;
      const countryCode = (geo.countryCode || '').toString().toUpperCase();
      const country = (geo.country || '').toString().toLowerCase();
      const isKenya = countryCode === 'KE' || country.includes('kenya');

      const payload = {
        ...base,
        publicIp,
        geo,
        isKenya,
      };

      this.logger.log(`Diagnostics requested — publicIp=${publicIp} isKenya=${isKenya}`);
      return payload;
    } catch (err) {
      this.logger.warn('Failed to resolve public IP / geo info, returning local diagnostics', err?.message ?? err);
      return {
        ...base,
        publicIp: null,
        geo: null,
        error: 'Failed to fetch public IP / geo info',
      };
    }
  }
}