import { TestBed } from '@angular/core/testing';

import nginxConf from '../../../../nginx.conf' with { loader: 'text' };

import { MAX_FILE_SIZE_MB } from './max-file-size.token';

/** Archivos de tamaño máximo que el backend admite en un envío, más 1 MB de margen. */
const MAX_FILES_PER_REQUEST = 12;

describe('MAX_FILE_SIZE_MB', () => {
  it('el proxy admite la petición completa que acepta el backend', () => {
    const proxyLimitMb = Number(/client_max_body_size\s+(\d+)m;/.exec(nginxConf)?.[1]);

    expect(proxyLimitMb).toBe(MAX_FILES_PER_REQUEST * TestBed.inject(MAX_FILE_SIZE_MB) + 1);
  });
});
