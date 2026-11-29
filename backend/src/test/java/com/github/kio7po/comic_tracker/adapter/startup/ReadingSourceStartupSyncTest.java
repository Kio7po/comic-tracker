package com.github.kio7po.comic_tracker.adapter.startup;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import com.github.kio7po.comic_tracker.domain.entities.User;
import com.github.kio7po.comic_tracker.domain.port.persistence.UserRepository;
import com.github.kio7po.comic_tracker.domain.service.ComicReadingSourceSyncReport;
import com.github.kio7po.comic_tracker.domain.service.ComicReadingSourceSyncService;
import com.github.kio7po.comic_tracker.domain.service.DiscoveryOutcome;

@ExtendWith(MockitoExtension.class)
class ReadingSourceStartupSyncTest {

    private static final String PROPERTY = "comic.reading-source.startup-sync.enabled";
    private static final ApplicationArguments NO_ARGUMENTS = new DefaultApplicationArguments();

    @Mock
    private ComicReadingSourceSyncService syncService;
    @Mock
    private UserRepository userRepository;

    private ReadingSourceStartupSync startupSync;

    @BeforeEach
    void setUp() {
        startupSync = new ReadingSourceStartupSync(syncService, userRepository, "admin");
    }

    private static User userWithId(Long id) {
        User user = new User();
        user.setId(id);
        return user;
    }

    private static ComicReadingSourceSyncReport emptyReport() {
        return new ComicReadingSourceSyncReport(List.of(), List.of(), List.of(), List.of(), List.of());
    }

    @Test
    void runAttributesTheSourcesToTheConfiguredUser() {
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(userWithId(7L)));
        when(syncService.sync(7L)).thenReturn(emptyReport());

        startupSync.run(NO_ARGUMENTS);

        verify(syncService).sync(7L);
    }

    @Test
    void runDoesNothingWhenThereIsNoSuchUser() {
        when(userRepository.findByUsername("admin")).thenReturn(Optional.empty());

        startupSync.run(NO_ARGUMENTS);

        verifyNoInteractions(syncService);
    }

    @Test
    void runDoesNotFailWhenAProviderCouldNotListItsSources() {
        // Propósito: un provider caído (por ejemplo Suwayomi sin arrancar) llega en el informe y solo se registra:
        // no debe tumbar nada.
        //
        // Flujo: la sincronización devuelve un informe con un provider fallido. El arranque lo registra y termina
        // sin excepción.
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(userWithId(7L)));
        when(syncService.sync(7L)).thenReturn(new ComicReadingSourceSyncReport(List.of(), List.of(), List.of(),
                List.of(), List.of(new DiscoveryOutcome.Failed("suwayomi", new RuntimeException("connection refused")))));

        assertThatCode(() -> startupSync.run(NO_ARGUMENTS)).doesNotThrowAnyException();
    }

    @Test
    void runDoesNotPropagateAFailureOfTheSync() {
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(userWithId(7L)));
        when(syncService.sync(7L)).thenThrow(new IllegalStateException("database unavailable"));

        assertThatCode(() -> startupSync.run(NO_ARGUMENTS)).doesNotThrowAnyException();
    }

    @Test
    void theComponentExistsOnlyWhenTheStartupSyncIsEnabled() {
        // Propósito: la sincronización al arrancar está apagada por defecto y solo se crea el componente cuando se
        // activa la propiedad.
        //
        // Flujo: se arranca un contexto mínimo tres veces: sin la propiedad y con ella en false no hay componente, y
        // con ella en true sí.
        ApplicationContextRunner runner = new ApplicationContextRunner()
                .withBean(ComicReadingSourceSyncService.class, () -> mock(ComicReadingSourceSyncService.class))
                .withBean(UserRepository.class, () -> mock(UserRepository.class))
                .withUserConfiguration(ReadingSourceStartupSync.class);

        runner.run(context -> assertThat(context).doesNotHaveBean(ReadingSourceStartupSync.class));
        runner.withPropertyValues(PROPERTY + "=false")
                .run(context -> assertThat(context).doesNotHaveBean(ReadingSourceStartupSync.class));
        runner.withPropertyValues(PROPERTY + "=true")
                .run(context -> assertThat(context).hasSingleBean(ReadingSourceStartupSync.class));
    }

}
