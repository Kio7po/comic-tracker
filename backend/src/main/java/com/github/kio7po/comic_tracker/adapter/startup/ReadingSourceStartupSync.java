package com.github.kio7po.comic_tracker.adapter.startup;

import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.github.kio7po.comic_tracker.domain.entities.User;
import com.github.kio7po.comic_tracker.domain.port.persistence.UserRepository;
import com.github.kio7po.comic_tracker.domain.service.ComicReadingSourceSyncReport;
import com.github.kio7po.comic_tracker.domain.service.ComicReadingSourceSyncService;

/**
 * Syncs the reading sources of every provider when the application starts, as if an admin had asked for it.
 * Meant for development, where the database is rebuilt on every start and the sources would have to be synced by
 * hand each time; off unless {@code comic.reading-source.startup-sync.enabled} is {@code true}.
 * <p>
 * It never stops the application from working: whatever goes wrong is logged and nothing more.
 */
@Component
@ConditionalOnProperty(name = "comic.reading-source.startup-sync.enabled", havingValue = "true")
public class ReadingSourceStartupSync implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ReadingSourceStartupSync.class);

    private final ComicReadingSourceSyncService syncService;
    private final UserRepository userRepository;
    private final String username;

    public ReadingSourceStartupSync(ComicReadingSourceSyncService syncService, UserRepository userRepository,
            @Value("${comic.reading-source.startup-sync.username}") String username) {
        this.syncService = syncService;
        this.userRepository = userRepository;
        this.username = username;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            Optional<User> user = userRepository.findByUsername(username);
            if (user.isEmpty()) {
                log.warn("Reading sources not synced at startup: there is no user named '{}' to attribute them to",
                        username);
                return;
            }
            ComicReadingSourceSyncReport report = syncService.sync(user.get().getId());
            log.info("Reading sources synced at startup: {} created, {} linked, {} updated, {} skipped",
                    report.created().size(), report.linked().size(), report.updated().size(),
                    report.skipped().size());
            report.failedProviders().forEach(failed -> log.warn("Provider '{}' couldn't list its sources: {}",
                    failed.providerKey(), failed.cause().getMessage()));
        } catch (RuntimeException e) {
            log.error("Reading sources not synced at startup", e);
        }
    }

}
