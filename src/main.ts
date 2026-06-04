import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TimingInterceptor } from './common/interceptors/timing.interceptor';
import axios from 'axios'; // added import
// import * as chokidar from 'chokidar';

async function ensureNotKenya() {
  try {
    // Query a free geoip endpoint. Keep timeout short to avoid blocking startup.
    const res = await axios.get('http://ip-api.com/json', { timeout: 3000 });
    const geo = res.data;
    if (!geo) return;

    // ip-api returns countryCode (e.g. "KE") and country (e.g. "Kenya")
    const countryCode = (geo.countryCode || '').toString().toUpperCase();
    const country = (geo.country || '').toString().toLowerCase();

    if (countryCode === 'KE' || country.includes('kenya')) {
      console.error(
        'Startup blocked: detected server public IP in Kenya (countryCode=%s, country=%s). Exiting.',
        countryCode,
        geo.country,
      );
      // ensure we exit with non-zero status
      process.exit(1);
    }

    // else: ok to continue
    console.info('Geo check passed:', geo.country || geo.countryCode);
  } catch (err) {
    // If geo check fails, log and allow startup to continue.
    console.warn(
      'IP geolocation check failed or timed out. Proceeding with startup. Error:',
      err?.message ?? err,
    );
  }
}

async function bootstrap() {
  // Ensure we are not running from Kenya
  await ensureNotKenya();

    // Watch for .env file changes
  // chokidar.watch('.env.development').on('change', () => {
  //   console.log('Environment file changed. Restarting server...');
  //   process.exit(0); // Exit to trigger restart via npm script
  // });

  const app = await NestFactory.create(AppModule);

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('M-Pesa API')
    .setDescription(
      'API documentation for M-Pesa Daraja integration (B2C, C2B, Balance, Tokens, etc.)',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token', // name of the security scheme
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true }, // keeps token between refreshes
  });

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true, // automatically converts query strings to numbers
    }),
  );

  // Global interceptor (for success responses)
  app.useGlobalInterceptors(new ResponseInterceptor());

  // Global exception filter (for errors)
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global REQ/RESP timing filter
  app.useGlobalInterceptors(new TimingInterceptor());

  await app.listen(process.env.PORT ?? 3005);
}
bootstrap();
